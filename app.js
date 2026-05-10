const sizePresets = {
  "note-cover": { width: 1280, height: 670 },
  "threads-square": { width: 1080, height: 1080 },
  "phone-guide": { width: 1080, height: 1920 },
  "app-landscape": { width: 1200, height: 675 },
  "simple-white": { width: 1200, height: 630 },
  "cream-landscape": { width: 1280, height: 720 },
};

const presets = {
  note: {
    sizePreset: "note-cover",
    template: "simple",
    bgColor: "#f6edd7",
    padding: 86,
    radius: 24,
    shadow: 26,
    imageScale: 88,
  },
  threads: {
    sizePreset: "threads-square",
    template: "roomy",
    bgColor: "#dfe3c1",
    padding: 96,
    radius: 28,
    shadow: 22,
    imageScale: 78,
  },
  phone: {
    sizePreset: "phone-guide",
    template: "phone",
    bgColor: "#f6edd7",
    padding: 118,
    radius: 30,
    shadow: 28,
    imageScale: 90,
  },
  app: {
    sizePreset: "app-landscape",
    template: "pc",
    bgColor: "#eadac7",
    padding: 74,
    radius: 22,
    shadow: 24,
    imageScale: 90,
  },
  white: {
    sizePreset: "simple-white",
    template: "simple",
    bgColor: "#ffffff",
    padding: 78,
    radius: 18,
    shadow: 16,
    imageScale: 88,
  },
  cream: {
    sizePreset: "cream-landscape",
    template: "roomy",
    bgColor: "#f6edd7",
    padding: 92,
    radius: 28,
    shadow: 18,
    imageScale: 82,
  },
};

const MAX_CUSTOM_SIZE = 5000;

const state = {
  image: null,
  objectUrl: "",
  template: "simple",
  sizePreset: "note-cover",
  bgColor: "#f6edd7",
  customColor: "#f6edd7",
  padding: 86,
  radius: 24,
  shadow: 26,
  imageScale: 88,
  lastRenderOk: false,
};

const els = {};

document.addEventListener("DOMContentLoaded", () => {
  bindElements();
  bindEvents();
  applyPreset("note");
  updateActionButtons();
});

function bindElements() {
  els.fileInput = document.getElementById("fileInput");
  els.dropZone = document.getElementById("dropZone");
  els.errorMessage = document.getElementById("errorMessage");
  els.statusMessage = document.getElementById("statusMessage");
  els.originalBlock = document.getElementById("originalBlock");
  els.originalPreview = document.getElementById("originalPreview");
  els.imageInfo = document.getElementById("imageInfo");
  els.sizePreset = document.getElementById("sizePreset");
  els.customSize = document.getElementById("customSize");
  els.customWidth = document.getElementById("customWidth");
  els.customHeight = document.getElementById("customHeight");
  els.sizeError = document.getElementById("sizeError");
  els.customColor = document.getElementById("customColor");
  els.paddingRange = document.getElementById("paddingRange");
  els.paddingValue = document.getElementById("paddingValue");
  els.radiusRange = document.getElementById("radiusRange");
  els.radiusValue = document.getElementById("radiusValue");
  els.shadowRange = document.getElementById("shadowRange");
  els.shadowValue = document.getElementById("shadowValue");
  els.imageScaleRange = document.getElementById("imageScaleRange");
  els.imageScaleValue = document.getElementById("imageScaleValue");
  els.previewCanvas = document.getElementById("previewCanvas");
  els.saveButton = document.getElementById("saveButton");
  els.resetButton = document.getElementById("resetButton");
}

function bindEvents() {
  els.fileInput.addEventListener("change", () => {
    const file = els.fileInput.files && els.fileInput.files[0];
    if (file) {
      handleImageFile(file);
    }
  });

  ["dragenter", "dragover"].forEach((eventName) => {
    els.dropZone.addEventListener(eventName, (event) => {
      event.preventDefault();
      els.dropZone.classList.add("is-dragging");
    });
  });

  ["dragleave", "drop"].forEach((eventName) => {
    els.dropZone.addEventListener(eventName, (event) => {
      event.preventDefault();
      els.dropZone.classList.remove("is-dragging");
    });
  });

  els.dropZone.addEventListener("drop", (event) => {
    const file = event.dataTransfer.files && event.dataTransfer.files[0];
    if (!file) {
      showError("画像ファイルをえらんでください");
      return;
    }
    handleImageFile(file);
  });

  document.addEventListener("paste", (event) => {
    const items = event.clipboardData && Array.from(event.clipboardData.items || []);
    const imageItem = items.find((item) => item.type.startsWith("image/"));
    if (!imageItem) {
      return;
    }
    const file = imageItem.getAsFile();
    if (file) {
      event.preventDefault();
      handleImageFile(file);
    }
  });

  document.querySelectorAll('input[name="preset"]').forEach((input) => {
    input.addEventListener("change", () => {
      applyPreset(input.value);
    });
  });

  els.sizePreset.addEventListener("change", () => {
    state.sizePreset = els.sizePreset.value;
    els.customSize.hidden = state.sizePreset !== "custom";
    renderPreview();
  });

  [els.customWidth, els.customHeight].forEach((input) => {
    input.addEventListener("input", renderPreview);
  });

  document.querySelectorAll('input[name="bgColor"]').forEach((input) => {
    input.addEventListener("change", () => {
      state.bgColor = input.value === "custom" ? state.customColor : input.value;
      renderPreview();
    });
  });

  els.customColor.addEventListener("input", () => {
    state.customColor = els.customColor.value;
    state.bgColor = state.customColor;
    document.querySelector('input[name="bgColor"][value="custom"]').checked = true;
    renderPreview();
  });

  els.paddingRange.addEventListener("input", () => {
    state.padding = Number(els.paddingRange.value);
    els.paddingValue.textContent = `${state.padding}px`;
    renderPreview();
  });

  els.radiusRange.addEventListener("input", () => {
    state.radius = Number(els.radiusRange.value);
    els.radiusValue.textContent = `${state.radius}px`;
    renderPreview();
  });

  els.shadowRange.addEventListener("input", () => {
    state.shadow = Number(els.shadowRange.value);
    els.shadowValue.textContent = String(state.shadow);
    renderPreview();
  });

  els.imageScaleRange.addEventListener("input", () => {
    state.imageScale = Number(els.imageScaleRange.value);
    els.imageScaleValue.textContent = `${state.imageScale}%`;
    renderPreview();
  });

  els.saveButton.addEventListener("click", saveImage);
  els.resetButton.addEventListener("click", resetSettings);
}

function applyPreset(presetName) {
  const preset = presets[presetName];
  if (!preset) {
    return;
  }

  state.template = preset.template;
  state.sizePreset = preset.sizePreset;
  state.bgColor = preset.bgColor;
  state.padding = preset.padding;
  state.radius = preset.radius;
  state.shadow = preset.shadow;
  state.imageScale = preset.imageScale;

  syncControlsFromState();
  renderPreview();
}

function syncControlsFromState() {
  els.sizePreset.value = state.sizePreset;
  els.customSize.hidden = state.sizePreset !== "custom";

  const colorInput = document.querySelector(`input[name="bgColor"][value="${state.bgColor}"]`);
  if (colorInput) {
    colorInput.checked = true;
  } else {
    const customInput = document.querySelector('input[name="bgColor"][value="custom"]');
    customInput.checked = true;
    state.customColor = state.bgColor;
    els.customColor.value = state.customColor;
  }

  els.paddingRange.value = String(state.padding);
  els.paddingValue.textContent = `${state.padding}px`;
  els.radiusRange.value = String(state.radius);
  els.radiusValue.textContent = `${state.radius}px`;
  els.shadowRange.value = String(state.shadow);
  els.shadowValue.textContent = String(state.shadow);
  els.imageScaleRange.value = String(state.imageScale);
  els.imageScaleValue.textContent = `${state.imageScale}%`;
}

function handleImageFile(file) {
  clearMessages();

  if (!isSupportedImage(file)) {
    showError("この形式にはまだ対応していません。PNG、JPG、WebP の画像をえらんでください。");
    return;
  }

  const nextUrl = URL.createObjectURL(file);
  const image = new Image();

  image.onload = () => {
    if (state.objectUrl) {
      URL.revokeObjectURL(state.objectUrl);
    }

    state.objectUrl = nextUrl;
    state.image = image;
    els.originalPreview.src = nextUrl;
    els.originalBlock.hidden = false;
    els.imageInfo.textContent = `元画像：${image.naturalWidth} × ${image.naturalHeight} px`;
    renderPreview();
  };

  image.onerror = () => {
    URL.revokeObjectURL(nextUrl);
    showError("画像の読み込みに失敗しました。別の画像で試してください。");
    updateActionButtons();
  };

  image.src = nextUrl;
}

function isSupportedImage(file) {
  const supportedTypes = ["image/png", "image/jpeg", "image/webp"];
  if (supportedTypes.includes(file.type.toLowerCase())) {
    return true;
  }
  return /\.(png|jpe?g|webp)$/i.test(file.name || "");
}

function renderPreview() {
  const canvas = els.previewCanvas;
  state.lastRenderOk = false;
  clearSizeError();

  const size = getOutputSize(state.sizePreset === "custom");
  const fallbackSize = size || { width: 1280, height: 670 };

  if (!size) {
    drawMessageCanvas(canvas, fallbackSize.width, fallbackSize.height, "サイズを確認してください");
    updateActionButtons();
    return;
  }

  try {
    canvas.width = size.width;
    canvas.height = size.height;
    const ctx = canvas.getContext("2d");

    ctx.clearRect(0, 0, size.width, size.height);
    ctx.fillStyle = state.bgColor;
    ctx.fillRect(0, 0, size.width, size.height);

    if (!state.image) {
      drawEmptyPreview(ctx, size.width, size.height);
    } else if (state.template === "phone") {
      drawPhoneTemplate(ctx, size.width, size.height);
    } else if (state.template === "pc") {
      drawPcTemplate(ctx, size.width, size.height);
    } else if (state.template === "roomy") {
      drawRoomyTemplate(ctx, size.width, size.height);
    } else {
      drawSimpleTemplate(ctx, size.width, size.height);
    }

    state.lastRenderOk = true;
  } catch (error) {
    drawMessageCanvas(canvas, 1280, 670, "プレビューを作れませんでした");
    showError("保存用画像の生成に失敗しました。少し小さなサイズで試してください。");
  }

  updateActionButtons();
}

function getOutputSize(showMessage) {
  if (state.sizePreset !== "custom") {
    return sizePresets[state.sizePreset];
  }

  const widthValue = els.customWidth.value.trim();
  const heightValue = els.customHeight.value.trim();

  if (!widthValue || !heightValue) {
    if (showMessage) {
      showSizeError("サイズを入力してください");
    }
    return null;
  }

  const width = Number(widthValue);
  const height = Number(heightValue);

  if (!Number.isFinite(width) || !Number.isFinite(height)) {
    if (showMessage) {
      showSizeError("サイズを数字で入力してください");
    }
    return null;
  }

  if (width <= 0 || height <= 0) {
    if (showMessage) {
      showSizeError("サイズは1以上で入力してください");
    }
    return null;
  }

  if (width > MAX_CUSTOM_SIZE || height > MAX_CUSTOM_SIZE) {
    if (showMessage) {
      showSizeError(`サイズは${MAX_CUSTOM_SIZE}px以内で入力してください`);
    }
    return null;
  }

  return {
    width: Math.round(width),
    height: Math.round(height),
  };
}

function drawSimpleTemplate(ctx, canvasWidth, canvasHeight) {
  const area = getMainArea(canvasWidth, canvasHeight, 1);
  const fit = containSize(
    state.image.naturalWidth,
    state.image.naturalHeight,
    area.width * getScale(),
    area.height * getScale()
  );
  const x = centerX(canvasWidth, fit.width);
  const y = centerY(canvasHeight, fit.height);
  drawRoundedImage(ctx, state.image, x, y, fit.width, fit.height, state.radius, {
    shadow: state.shadow > 0,
    shadowAlpha: getShadowAlpha(0.18),
    shadowBlur: getShadowBlur(28),
    shadowOffsetY: getShadowOffset(14),
  });
}

function drawPhoneTemplate(ctx, canvasWidth, canvasHeight) {
  const area = getMainArea(canvasWidth, canvasHeight, 0.96);
  const scale = getScale();
  const maxWidth = area.width * scale;
  const maxHeight = area.height * scale;
  const frameAspect = 0.49;

  let frameHeight = maxHeight;
  let frameWidth = frameHeight * frameAspect;

  if (frameWidth > maxWidth) {
    frameWidth = maxWidth;
    frameHeight = frameWidth / frameAspect;
  }

  frameWidth = Math.max(120, frameWidth);
  frameHeight = Math.max(240, frameHeight);

  const frameX = centerX(canvasWidth, frameWidth);
  const frameY = centerY(canvasHeight, frameHeight);
  const frameRadius = clamp(frameWidth * 0.12, 28, 58);
  const bezel = clamp(frameWidth * 0.055, 10, 22);
  const topBezel = bezel * 1.45;
  const bottomBezel = bezel * 1.25;

  if (state.shadow > 0) {
    drawRoundedShadow(
      ctx,
      frameX,
      frameY,
      frameWidth,
      frameHeight,
      frameRadius,
      getShadowAlpha(0.2),
      getShadowBlur(34),
      getShadowOffset(16)
    );
  }

  ctx.fillStyle = "#2e302d";
  roundedRectPath(ctx, frameX, frameY, frameWidth, frameHeight, frameRadius);
  ctx.fill();

  const speakerWidth = frameWidth * 0.22;
  const speakerHeight = clamp(frameHeight * 0.007, 4, 7);
  ctx.fillStyle = "rgba(255,255,255,0.22)";
  roundedRectPath(
    ctx,
    centerX(canvasWidth, speakerWidth),
    frameY + bezel * 0.55,
    speakerWidth,
    speakerHeight,
    speakerHeight / 2
  );
  ctx.fill();

  const screenX = frameX + bezel;
  const screenY = frameY + topBezel;
  const screenWidth = frameWidth - bezel * 2;
  const screenHeight = frameHeight - topBezel - bottomBezel;
  const screenRadius = Math.min(
    Math.max(state.radius, 28),
    screenWidth / 2,
    screenHeight / 2
  );

  drawContainedRoundedImage(
    ctx,
    state.image,
    screenX,
    screenY,
    screenWidth,
    screenHeight,
    screenRadius,
    "#111312"
  );
}

function drawPcTemplate(ctx, canvasWidth, canvasHeight) {
  const area = getMainArea(canvasWidth, canvasHeight, 1);
  const scale = getScale();
  const maxWidth = area.width * scale;
  const maxHeight = area.height * scale;
  const barHeight = clamp(canvasHeight * 0.065, 34, 58);
  const screenshotMaxHeight = Math.max(80, maxHeight - barHeight);
  const fit = containSize(
    state.image.naturalWidth,
    state.image.naturalHeight,
    maxWidth,
    screenshotMaxHeight
  );

  const cardWidth = fit.width;
  const cardHeight = fit.height + barHeight;
  const cardX = centerX(canvasWidth, cardWidth);
  const cardY = centerY(canvasHeight, cardHeight);
  const cardRadius = Math.min(Math.max(state.radius, 14), 34);

  if (state.shadow > 0) {
    drawRoundedShadow(
      ctx,
      cardX,
      cardY,
      cardWidth,
      cardHeight,
      cardRadius,
      getShadowAlpha(0.16),
      getShadowBlur(30),
      getShadowOffset(14)
    );
  }

  ctx.save();
  roundedRectPath(ctx, cardX, cardY, cardWidth, cardHeight, cardRadius);
  ctx.clip();

  ctx.fillStyle = "#fffdf9";
  ctx.fillRect(cardX, cardY, cardWidth, cardHeight);
  ctx.fillStyle = "#ebe2d3";
  ctx.fillRect(cardX, cardY, cardWidth, barHeight);
  ctx.fillStyle = "rgba(47,43,36,0.1)";
  ctx.fillRect(cardX, cardY + barHeight - 1, cardWidth, 1);

  const buttonSize = clamp(barHeight * 0.22, 7, 11);
  const buttonY = cardY + barHeight / 2;
  const firstButtonX = cardX + clamp(barHeight * 0.42, 16, 26);
  ["#d88a7b", "#d8b96a", "#7fa06b"].forEach((color, index) => {
    ctx.beginPath();
    ctx.fillStyle = color;
    ctx.arc(firstButtonX + index * buttonSize * 2.2, buttonY, buttonSize, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.drawImage(state.image, cardX, cardY + barHeight, fit.width, fit.height);
  ctx.restore();
}

function drawRoomyTemplate(ctx, canvasWidth, canvasHeight) {
  const area = getMainArea(canvasWidth, canvasHeight, 1);
  const scale = getScale() * 0.78;
  const fit = containSize(
    state.image.naturalWidth,
    state.image.naturalHeight,
    area.width * scale,
    area.height * scale
  );
  const x = centerX(canvasWidth, fit.width);
  const y = centerY(canvasHeight, fit.height);
  drawRoundedImage(ctx, state.image, x, y, fit.width, fit.height, state.radius, {
    shadow: state.shadow > 0,
    shadowAlpha: getShadowAlpha(0.12),
    shadowBlur: getShadowBlur(20),
    shadowOffsetY: getShadowOffset(10),
  });
}

function drawEmptyPreview(ctx, canvasWidth, canvasHeight) {
  const boxWidth = Math.min(canvasWidth * 0.72, 620);
  const boxHeight = Math.min(canvasHeight * 0.34, 190);
  const x = centerX(canvasWidth, boxWidth);
  const y = centerY(canvasHeight, boxHeight);

  ctx.save();
  ctx.fillStyle = "rgba(255,253,247,0.78)";
  ctx.strokeStyle = "rgba(104,116,73,0.32)";
  ctx.lineWidth = Math.max(2, Math.min(canvasWidth, canvasHeight) * 0.003);
  roundedRectPath(ctx, x, y, boxWidth, boxHeight, 24);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#4d5934";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `${Math.max(22, Math.round(canvasWidth * 0.026))}px sans-serif`;
  ctx.fillText("画像をいれるとプレビューが出ます", canvasWidth / 2, canvasHeight / 2);
  ctx.restore();
}

function drawMessageCanvas(canvas, width, height, message) {
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = state.bgColor;
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = "#4d5934";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `${Math.max(22, Math.round(width * 0.026))}px sans-serif`;
  ctx.fillText(message, width / 2, height / 2);
}

function drawRoundedImage(ctx, image, x, y, width, height, radius, options = {}) {
  if (options.shadow) {
    drawRoundedShadow(
      ctx,
      x,
      y,
      width,
      height,
      radius,
      options.shadowAlpha || 0.16,
      options.shadowBlur || 24,
      options.shadowOffsetY || 12
    );
  }

  ctx.save();
  roundedRectPath(ctx, x, y, width, height, radius);
  ctx.clip();
  ctx.fillStyle = options.fillStyle || "#fff";
  ctx.fillRect(x, y, width, height);
  ctx.drawImage(image, x, y, width, height);
  ctx.restore();
}

function drawContainedRoundedImage(ctx, image, x, y, width, height, radius, fillStyle) {
  const fit = containSize(image.naturalWidth, image.naturalHeight, width, height);
  const imageX = x + (width - fit.width) / 2;
  const imageY = y + (height - fit.height) / 2;

  ctx.save();
  roundedRectPath(ctx, x, y, width, height, radius);
  ctx.clip();
  ctx.fillStyle = fillStyle;
  ctx.fillRect(x, y, width, height);
  ctx.drawImage(image, imageX, imageY, fit.width, fit.height);
  ctx.restore();
}

function drawRoundedShadow(ctx, x, y, width, height, radius, alpha, blur, offsetY) {
  ctx.save();
  ctx.shadowColor = `rgba(64, 48, 28, ${alpha})`;
  ctx.shadowBlur = blur;
  ctx.shadowOffsetY = offsetY;
  ctx.shadowOffsetX = 0;
  ctx.fillStyle = "rgba(255, 255, 255, 0.96)";
  roundedRectPath(ctx, x, y, width, height, radius);
  ctx.fill();
  ctx.restore();
}

function roundedRectPath(ctx, x, y, width, height, radius) {
  const safeRadius = Math.max(0, Math.min(radius, width / 2, height / 2));
  ctx.beginPath();
  ctx.moveTo(x + safeRadius, y);
  ctx.lineTo(x + width - safeRadius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + safeRadius);
  ctx.lineTo(x + width, y + height - safeRadius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - safeRadius, y + height);
  ctx.lineTo(x + safeRadius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - safeRadius);
  ctx.lineTo(x, y + safeRadius);
  ctx.quadraticCurveTo(x, y, x + safeRadius, y);
  ctx.closePath();
}

function containSize(sourceWidth, sourceHeight, maxWidth, maxHeight) {
  const ratio = Math.min(maxWidth / sourceWidth, maxHeight / sourceHeight);
  return {
    width: Math.max(1, sourceWidth * ratio),
    height: Math.max(1, sourceHeight * ratio),
  };
}

function getMainArea(canvasWidth, canvasHeight, templateRatio) {
  const padding = Math.min(
    state.padding,
    Math.max(10, canvasWidth * 0.4),
    Math.max(10, canvasHeight * 0.4)
  );
  return {
    width: Math.max(40, (canvasWidth - padding * 2) * templateRatio),
    height: Math.max(40, (canvasHeight - padding * 2) * templateRatio),
  };
}

function getScale() {
  return state.imageScale / 100;
}

function getShadowAlpha(baseAlpha) {
  return baseAlpha * (state.shadow / 24);
}

function getShadowBlur(baseBlur) {
  return baseBlur * (state.shadow / 24);
}

function getShadowOffset(baseOffset) {
  return baseOffset * (state.shadow / 24);
}

function centerX(canvasWidth, width) {
  return (canvasWidth - width) / 2;
}

function centerY(canvasHeight, height) {
  return (canvasHeight - height) / 2;
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

async function saveImage() {
  clearMessages();

  if (!state.image) {
    showError("画像ファイルをえらんでください");
    return;
  }

  if (!getOutputSize(true)) {
    updateActionButtons();
    return;
  }

  try {
    const blob = await createPngBlob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = createFileName();
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showStatus("PNG画像を保存できます。");
  } catch (error) {
    showError("保存用画像の生成に失敗しました。もう一度試してください。");
  }
}

function createPngBlob() {
  renderPreview();

  return new Promise((resolve, reject) => {
    if (!state.lastRenderOk) {
      reject(new Error("render failed"));
      return;
    }

    els.previewCanvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
      } else {
        reject(new Error("blob failed"));
      }
    }, "image/png");
  });
}

function createFileName() {
  const now = new Date();
  const year = now.getFullYear();
  const month = pad(now.getMonth() + 1);
  const day = pad(now.getDate());
  const hour = pad(now.getHours());
  const minute = pad(now.getMinutes());
  const second = pad(now.getSeconds());
  return `screenshot-daishi_${year}-${month}-${day}T${hour}-${minute}-${second}.png`;
}

function pad(value) {
  return String(value).padStart(2, "0");
}

function updateActionButtons() {
  const canUseImage = Boolean(state.image);
  const sizeIsValid = Boolean(getOutputSize(false));
  els.saveButton.disabled = !canUseImage || !sizeIsValid || !state.lastRenderOk;
}

function resetSettings() {
  clearMessages();
  applyPreset("note");
  const defaultPreset = document.querySelector('input[name="preset"][value="note"]');
  if (defaultPreset) {
    defaultPreset.checked = true;
  }
  showStatus("設定をリセットしました。");
}

function clearMessages() {
  els.errorMessage.textContent = "";
  els.statusMessage.textContent = "";
  clearSizeError();
}

function clearSizeError() {
  els.sizeError.textContent = "";
}

function showError(message) {
  els.errorMessage.textContent = message;
  els.statusMessage.textContent = "";
}

function showSizeError(message) {
  els.sizeError.textContent = message;
  els.statusMessage.textContent = "";
}

function showStatus(message) {
  els.statusMessage.textContent = message;
  els.errorMessage.textContent = "";
}
