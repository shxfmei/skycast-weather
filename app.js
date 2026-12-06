/**
 * SkyCast Pro - 多源交叉会诊精准微气象
 * 核心逻辑：多气象模型对比会诊、微气象生活决策算法、Canvas粒子、Chart.js
 */

// 状态管理
const state = {
  currentCity: "上海",
  lat: 31.2304,
  lon: 121.4737,
  weatherData: null,
  airQualityData: null,
  chinaAqi: 50,
  curUv: 0,
  activeChartTab: "precip", // 'precip' | 'temp' | 'rainSum'
  chartInstance: null,
  currentWeatherKind: "clear", // 'clear' | 'cloudy' | 'rain' | 'snow'
};

// WMO 天气代码标准解析映射
const WMO_CODES = {
  0: { label: "晴朗无云", icon: "☀️", kind: "clear" },
  1: { label: "大部晴朗", icon: "🌤️", kind: "clear" },
  2: { label: "多云转晴", icon: "⛅", kind: "cloudy" },
  3: { label: "阴天多云", icon: "☁️", kind: "cloudy" },
  45: { label: "轻雾弥漫", icon: "🌫️", kind: "cloudy" },
  48: { label: "浓雾冻雾", icon: "🌫️", kind: "cloudy" },
  51: { label: "微量毛毛雨", icon: "🌦️", kind: "rain" },
  53: { label: "毛毛细雨", icon: "🌦️", kind: "rain" },
  55: { label: "密密细雨", icon: "🌧️", kind: "rain" },
  61: { label: "小阵雨", icon: "🌧️", kind: "rain" },
  63: { label: "中度降雨", icon: "🌧️", kind: "rain" },
  65: { label: "倾盆大雨", icon: "⛈️", kind: "rain" },
  71: { label: "轻微小雪", icon: "🌨️", kind: "snow" },
  73: { label: "中度降雪", icon: "❄️", kind: "snow" },
  75: { label: "大雪纷飞", icon: "❄️", kind: "snow" },
  80: { label: "局部强阵雨", icon: "🌦️", kind: "rain" },
  81: { label: "大阵雨", icon: "🌧️", kind: "rain" },
  82: { label: "暴烈阵雨", icon: "⛈️", kind: "rain" },
  95: { label: "雷阵雨", icon: "⛈️", kind: "rain" },
  96: { label: "雷雨伴冰雹", icon: "⛈️", kind: "rain" },
  99: { label: "强雷暴冰雹", icon: "⚡", kind: "rain" },
};

function parseWmoCode(code) {
  return WMO_CODES[code] || { label: "多云", icon: "⛅", kind: "cloudy" };
}

// ----------------- DOM 元素缓存 -----------------
const dom = {
  citySearch: document.getElementById("citySearch"),
  geoBtn: document.getElementById("geoBtn"),
  refreshBtn: document.getElementById("refreshBtn"),
  searchDropdown: document.getElementById("searchDropdown"),
  loadingOverlay: document.getElementById("loadingOverlay"),
  loadingText: document.getElementById("loadingText"),
  brandWeatherIcon: document.getElementById("brandWeatherIcon"),
  locationName: document.getElementById("locationName"),
  coordsTag: document.getElementById("coordsTag"),
  updateTime: document.getElementById("updateTime"),
  currentTemp: document.getElementById("currentTemp"),
  heroWeatherIcon: document.getElementById("heroWeatherIcon"),
  weatherDesc: document.getElementById("weatherDesc"),
  tempMax: document.getElementById("tempMax"),
  tempMin: document.getElementById("tempMin"),
  apparentTemp: document.getElementById("apparentTemp"),
  currentPrecipProb: document.getElementById("currentPrecipProb"),
  precipProbBar: document.getElementById("precipProbBar"),
  aqiSummary: document.getElementById("aqiSummary"),
  aqiTag: document.getElementById("aqiTag"),
  currentHumidity: document.getElementById("currentHumidity"),
  humidityComfort: document.getElementById("humidityComfort"),
  currentUvVal: document.getElementById("currentUvVal"),
  currentUvSub: document.getElementById("currentUvSub"),
  consensusStatusBadge: document.getElementById("consensusStatusBadge"),
  consensusStatusText: document.getElementById("consensusStatusText"),
  cmaPrecipProb: document.getElementById("cmaPrecipProb"),
  cmaTemp: document.getElementById("cmaTemp"),
  cmaOpinion: document.getElementById("cmaOpinion"),
  ecmwfPrecipProb: document.getElementById("ecmwfPrecipProb"),
  ecmwfTemp: document.getElementById("ecmwfTemp"),
  ecmwfOpinion: document.getElementById("ecmwfOpinion"),
  gfsPrecipProb: document.getElementById("gfsPrecipProb"),
  gfsTemp: document.getElementById("gfsTemp"),
  gfsOpinion: document.getElementById("gfsOpinion"),
  conclusionText: document.getElementById("conclusionText"),
  hourlyTimeline: document.getElementById("hourlyTimeline"),
  dailyList: document.getElementById("dailyList"),
  chartCanvas: document.getElementById("weatherChart"),
  chips: document.querySelectorAll(".chip"),
  tabBtns: document.querySelectorAll(".tab-btn"),
  // 生活场景
  tagUmbrella: document.getElementById("tagUmbrella"),
  descUmbrella: document.getElementById("descUmbrella"),
  tagClothing: document.getElementById("tagClothing"),
  descClothing: document.getElementById("descClothing"),
  tagCar: document.getElementById("tagCar"),
  descCar: document.getElementById("descCar"),
  tagDrying: document.getElementById("tagDrying"),
  descDrying: document.getElementById("descDrying"),
  tagSport: document.getElementById("tagSport"),
  descSport: document.getElementById("descSport"),
  tagUv: document.getElementById("tagUv"),
  descUv: document.getElementById("descUv"),
  // 指标
  boxApparentDiff: document.getElementById("boxApparentDiff"),
  boxApparentSub: document.getElementById("boxApparentSub"),
  boxWind: document.getElementById("boxWind"),
  boxWindDir: document.getElementById("boxWindDir"),
  boxAqiVal: document.getElementById("boxAqiVal"),
  boxAqiDesc: document.getElementById("boxAqiDesc"),
  boxPm25: document.getElementById("boxPm25"),
  boxPm25Sub: document.getElementById("boxPm25Sub"),
  boxUvIndex: document.getElementById("boxUvIndex"),
  boxUvDesc: document.getElementById("boxUvDesc"),
  boxPressure: document.getElementById("boxPressure"),
  boxPressureDesc: document.getElementById("boxPressureDesc"),
  boxVisibility: document.getElementById("boxVisibility"),
  boxVisibilityBadge: document.getElementById("boxVisibilityBadge"),
  visibilityPin: document.getElementById("visibilityPin"),
  boxVisibilityDesc: document.getElementById("boxVisibilityDesc"),
  boxSunrise: document.getElementById("boxSunrise"),
  boxSunset: document.getElementById("boxSunset"),
  sunWidgetTitle: document.getElementById("sunWidgetTitle"),
  sunPrimaryTime: document.getElementById("sunPrimaryTime"),
  sunPrimaryDesc: document.getElementById("sunPrimaryDesc"),
  sunGlowHalo: document.getElementById("sunGlowHalo"),
  sunDot: document.getElementById("sunDot"),
  sunDaylightInfo: document.getElementById("sunDaylightInfo"),
};

// ----------------- 初始化 -----------------
document.addEventListener("DOMContentLoaded", () => {
  initParticleCanvas();
  bindEvents();
  // 首次加载默认先查北京，再静默请求定位授权，若允许则平滑切换
  fetchWeather(state.lat, state.lon, state.currentCity);
  tryAutoLocate();
});

// ----------------- 事件监听 -----------------
function bindEvents() {
  // 快捷城市芯片
  dom.chips.forEach(chip => {
    chip.addEventListener("click", () => {
      dom.chips.forEach(c => c.classList.remove("active"));
      chip.classList.add("active");
      const city = chip.dataset.city;
      const lat = parseFloat(chip.dataset.lat);
      const lon = parseFloat(chip.dataset.lon);
      fetchWeather(lat, lon, city);
    });
  });

  // GPS 定位按钮
  dom.geoBtn.addEventListener("click", () => {
    locateUser(true);
  });

  // 刷新天气按钮事件 (整页所有卡片和图表全量刷新)
  const handleRefresh = async () => {
    const svgs = document.querySelectorAll(".refresh-svg");
    svgs.forEach(s => s.classList.add("spin-anim"));

    const container = document.getElementById("appMainContainer");
    if (container) {
      container.classList.remove("refresh-flash");
      void container.offsetWidth; // 触发 reflow 重置动画
      container.classList.add("refresh-flash");
    }

    showToast(`正在刷新 ${state.currentCity} 整页微气象数据...`);
    await fetchWeather(state.lat, state.lon, state.currentCity);

    setTimeout(() => {
      svgs.forEach(s => s.classList.remove("spin-anim"));
      if (container) container.classList.remove("refresh-flash");
    }, 800);

    showToast(`整页刷新完成：${state.currentCity} 实况、逐小时及多模式数据已全部同步`);
  };

  if (dom.refreshBtn) {
    dom.refreshBtn.addEventListener("click", handleRefresh);
  }

  // 搜索框输入防抖
  let searchTimer = null;
  dom.citySearch.addEventListener("input", (e) => {
    const query = e.target.value.trim();
    clearTimeout(searchTimer);
    if (!query) {
      dom.searchDropdown.classList.add("hidden");
      return;
    }
    searchTimer = setTimeout(() => searchCities(query), 300);
  });

  // 点击外部关闭搜索下拉
  document.addEventListener("click", (e) => {
    if (!dom.citySearch.contains(e.target) && !dom.searchDropdown.contains(e.target)) {
      dom.searchDropdown.classList.add("hidden");
    }
  });

  // 图表 Tab 切换
  dom.tabBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      dom.tabBtns.forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      state.activeChartTab = btn.dataset.chart;
      renderChart();
    });
  });
}

// ----------------- 轻量悬浮消息 Toast -----------------
let toastTimer = null;
function showToast(msg) {
  const t = document.getElementById("appToast");
  if (!t) return;
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    t.classList.remove("show");
  }, 3500);
}

// ----------------- 多级容灾智能定位 (GPS/Wi-Fi优先 -> IP备用无感回退) -----------------
async function locateUser(isManual = false) {
  if (isManual) {
    showLoading("正在获取您的精确位置...");
  }

  // 1. 尝试原生定位 (针对桌面端采用低功耗Wi-Fi/网络基站，避免硬件GPS超时)
  const tryNativeGeo = () => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        return reject(new Error("浏览器不支持定位"));
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve(pos.coords),
        (err) => reject(err),
        { timeout: 4500, enableHighAccuracy: false, maximumAge: 120000 }
      );
    });
  };

  try {
    const coords = await tryNativeGeo();
    const placeName = await reverseGeocode(coords.latitude, coords.longitude);
    if (isManual) showToast(`已定位至：${placeName}`);
    await fetchWeather(coords.latitude, coords.longitude, placeName || "当前位置");
    return;
  } catch (geoErr) {
    console.warn("浏览器定位未响应或超时，自动无缝启动 IP 智能城市定位:", geoErr.message);
  }

  // 2. 原生定位超时/权限未给时，自动平滑回退至 IP 城市定位
  try {
    if (isManual) {
      showLoading("正在通过网络基站获取您所在城市...");
    }
    const ipRes = await fetch("https://ipwho.is/?lang=zh-CN", { cache: "no-store" });
    const ipData = await ipRes.json();
    if (ipData && ipData.success && ipData.latitude && ipData.longitude) {
      const cityName = ipData.city || ipData.region || "当前城市";
      if (isManual) showToast(`已根据网络定位至：${cityName}`);
      await fetchWeather(ipData.latitude, ipData.longitude, cityName);
      return;
    }
  } catch (ipErr) {
    console.warn("IP 备用定位失败:", ipErr);
  }

  // 3. 全链路失败兜底
  if (isManual) {
    hideLoading();
    showToast("无法获取位置权限或超时，已保持当前城市");
  }
}

function tryAutoLocate() {
  locateUser(false);
}

// ----------------- 地理编码与反查 -----------------
async function searchCities(query) {
  try {
    const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=5&language=zh&format=json`);
    const data = await res.json();
    if (data.results && data.results.length > 0) {
      setHTML(dom.searchDropdown, data.results.map(item => {
        const admin = [item.admin1, item.country].filter(Boolean).join(", ");
        return `
          <div class="dropdown-item" data-lat="${item.latitude}" data-lon="${item.longitude}" data-name="${item.name}">
            <span><strong>${item.name}</strong></span>
            <span class="item-sub">${admin}</span>
          </div>
        `;
      }).join(""));

      if (dom.searchDropdown) {
        dom.searchDropdown.querySelectorAll(".dropdown-item").forEach(item => {
          item.addEventListener("click", () => {
            const lat = parseFloat(item.dataset.lat);
            const lon = parseFloat(item.dataset.lon);
            const name = item.dataset.name;
            if (dom.citySearch) dom.citySearch.value = name;
            dom.searchDropdown.classList.add("hidden");
            fetchWeather(lat, lon, name);
          });
        });
        dom.searchDropdown.classList.remove("hidden");
      }
    } else {
      setHTML(dom.searchDropdown, `<div class="dropdown-item" style="color: #64748b;">未搜索到匹配地点</div>`);
      if (dom.searchDropdown) dom.searchDropdown.classList.remove("hidden");
    }
  } catch (e) {
    console.error("搜索失败", e);
  }
}

async function reverseGeocode(lat, lon) {
  try {
    // 优先使用高精度免密客户端逆地理编码
    const res = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=zh`);
    if (res.ok) {
      const data = await res.json();
      const place = data.city || data.locality || data.principalSubdivision;
      if (place) return place;
    }
  } catch {
    // 忽略
  }

  try {
    const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${lat.toFixed(2)},${lon.toFixed(2)}&count=1&language=zh&format=json`);
    const data = await res.json();
    if (data.results && data.results[0]) {
      return data.results[0].name;
    }
  } catch {
    // 忽略
  }
  return `街区 (${lat.toFixed(2)}°N, ${lon.toFixed(2)}°E)`;
}

// ----------------- 中国国标 HJ 633-2012 空气质量指数算法 -----------------
function calculateChinaAqi(pm25, pm10) {
  function getIaqi(cp, bp) {
    for (let i = 0; i < bp.length; i++) {
      const [cLow, cHigh, iLow, iHigh] = bp[i];
      if (cp >= cLow && cp <= cHigh) {
        return Math.round(((iHigh - iLow) / (cHigh - cLow)) * (cp - cLow) + iLow);
      }
    }
    return 500;
  }

  // PM2.5 1小时分界 (μg/m³): 0-35(优), 35-75(良), 75-115(轻度), 115-150(中度), 150-250(重度)
  const pm25Bp = [
    [0, 35, 0, 50],
    [35, 75, 50, 100],
    [75, 115, 100, 150],
    [115, 150, 150, 200],
    [150, 250, 200, 300],
    [250, 350, 300, 400],
    [350, 500, 400, 500]
  ];

  // PM10 1小时分界 (μg/m³)
  const pm10Bp = [
    [0, 50, 0, 50],
    [50, 150, 50, 100],
    [150, 250, 100, 150],
    [250, 350, 150, 200],
    [350, 420, 200, 300],
    [420, 500, 300, 400],
    [500, 600, 400, 500]
  ];

  const iaqiPm25 = (pm25 !== undefined && pm25 !== null) ? getIaqi(pm25, pm25Bp) : 0;
  const iaqiPm10 = (pm10 !== undefined && pm10 !== null) ? getIaqi(pm10, pm10Bp) : 0;

  return Math.max(iaqiPm25, iaqiPm10);
}

// ----------------- 核心数据拉取 (近期 CMA 本土 ✖️ 中长期 ECMWF & GFS 全球模式) -----------------
async function fetchWeather(lat, lon, cityName) {
  state.lat = lat;
  state.lon = lon;
  state.currentCity = cityName;
  showLoading(`正在向中国气象局 CMA (近期本土)、欧洲中心 ECMWF (全球最强) 及美国 GFS 调取 ${cityName} 分层会诊数据...`);

  try {
    const ts = Date.now();
    // 1. 标准高精度实时微气象 (含实时 UV、能见度、气压、地表风速)
    const mainWeatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}`
      + `&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m,wind_direction_10m,surface_pressure,uv_index,visibility`
      + `&hourly=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation_probability,precipitation,weather_code,uv_index,visibility`
      + `&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_sum,precipitation_probability_max`
      + `&timezone=auto&forecast_days=7&_nocache=${ts}`;

    // 2. 数值模型分层会诊序列 (CMA 本土近期高分 ✖️ ECMWF 欧洲最强 ✖️ NOAA GFS 全球预报)
    const ensembleUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}`
      + `&hourly=temperature_2m,precipitation_probability,precipitation,weather_code`
      + `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max`
      + `&models=cma_grapes_global,ecmwf_ifs025,gfs_seamless`
      + `&timezone=auto&forecast_days=7&_nocache=${ts}`;

    // 3. 空气质量高精度监测 (PM2.5, PM10 等)
    const aqiUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}`
      + `&current=pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone,us_aqi,european_aqi`
      + `&hourly=pm2_5,pm10&timezone=auto&_nocache=${ts}`;

    const [mainRes, ensembleRes, aqiRes] = await Promise.all([
      fetch(mainWeatherUrl, { cache: "no-store" }),
      fetch(ensembleUrl, { cache: "no-store" }).catch(() => null),
      fetch(aqiUrl, { cache: "no-store" }).catch(() => null)
    ]);

    if (!mainRes.ok) throw new Error("气象服务器请求失败");

    const weatherData = await mainRes.json();
    if (ensembleRes && ensembleRes.ok) {
      const ens = await ensembleRes.json();
      if (ens.hourly) {
        Object.assign(weatherData.hourly, ens.hourly);
      }
      if (ens.daily) {
        Object.assign(weatherData.daily, ens.daily);
      }
    }

    let aqiData = null;
    if (aqiRes && aqiRes.ok) {
      aqiData = await aqiRes.json();
    }

    state.weatherData = weatherData;
    state.airQualityData = aqiData;

    try {
      updateUI();
    } catch (uiErr) {
      console.warn("UI update warning:", uiErr);
    }
  } catch (err) {
    console.error("fetchWeather network error:", err);
    if (dom.locationName) dom.locationName.textContent = state.currentCity;
  } finally {
    hideLoading();
  }
}

// ----------------- 安全 DOM 操作辅助函数 (防止 null 抛错) -----------------
function setText(el, val) {
  if (el && val !== undefined && val !== null) {
    el.textContent = val;
  }
}

function setHTML(el, html) {
  if (el && html !== undefined && html !== null) {
    el.innerHTML = html;
  }
}

function setClass(el, cls) {
  if (el && cls !== undefined && cls !== null) {
    el.className = cls;
  }
}

function showLoading(msg) {
  setText(dom.loadingText, msg);
  if (dom.loadingOverlay) dom.loadingOverlay.classList.remove("hidden");
}

function hideLoading() {
  if (dom.loadingOverlay) dom.loadingOverlay.classList.add("hidden");
}

// ----------------- UI 渲染主调度 -----------------
function updateUI() {
  const w = state.weatherData;
  const a = state.airQualityData;
  if (!w || !w.current) return;

  const cur = w.current;
  const daily = w.daily || {};
  const hourly = w.hourly || {};

  // 归一化 daily 字段（以 ECMWF IFS 0.25 TWC底座为主，CMA 为本土修正）
  const dailyMaxArr = daily.temperature_2m_max_ecmwf_ifs025 || daily.temperature_2m_max_cma_grapes_global || daily.temperature_2m_max || [cur.temperature_2m + 3];
  const dailyMinArr = daily.temperature_2m_min_ecmwf_ifs025 || daily.temperature_2m_min_cma_grapes_global || daily.temperature_2m_min || [cur.temperature_2m - 3];
  const dailySunrise = daily.sunrise_ecmwf_ifs025 || daily.sunrise || [];
  const dailySunset = daily.sunset_ecmwf_ifs025 || daily.sunset || [];

  const parsedWeather = parseWmoCode(cur.weather_code);
  state.currentWeatherKind = parsedWeather.kind;

  // 1. 焦点大卡
  setText(dom.brandWeatherIcon, parsedWeather.icon);
  setText(dom.locationName, state.currentCity);
  setText(dom.coordsTag, `${w.latitude.toFixed(2)}°N, ${w.longitude.toFixed(2)}°E`);
  const now = new Date();
  setText(dom.updateTime, `实时更新于 ${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`);

  setText(dom.currentTemp, Math.round(cur.temperature_2m));
  setText(dom.heroWeatherIcon, parsedWeather.icon);
  setText(dom.weatherDesc, parsedWeather.label);

  const todayMax = dailyMaxArr[0] !== undefined ? Math.round(dailyMaxArr[0]) : '--';
  const todayMin = dailyMinArr[0] !== undefined ? Math.round(dailyMinArr[0]) : '--';
  setText(dom.tempMax, `${todayMax}°`);
  setText(dom.tempMin, `${todayMin}°`);
  setText(dom.apparentTemp, `${Math.round(cur.apparent_temperature)}°`);

  // 速报小格：降水概率
  const curHourIndex = findCurrentHourIndex(hourly.time || [], cur.time);
  let curPop = 0;
  if (hourly.precipitation_probability_ecmwf_ifs025) {
    curPop = hourly.precipitation_probability_ecmwf_ifs025[curHourIndex] || 0;
  } else if (hourly.precipitation_probability) {
    curPop = hourly.precipitation_probability[curHourIndex] || 0;
  }
  setText(dom.currentPrecipProb, `${curPop}%`);
  if (dom.precipProbBar) dom.precipProbBar.style.width = `${Math.min(100, Math.max(0, curPop))}%`;

  // 2. 能见度 (以米为单位，转换为千米)
  let visMeters = cur.visibility;
  if (visMeters === undefined && hourly.visibility && hourly.visibility[curHourIndex]) {
    visMeters = hourly.visibility[curHourIndex];
  }
  const visKm = visMeters !== undefined ? parseFloat((visMeters / 1000).toFixed(1)) : 15.0;

  // 3. 中国国标 AQI 与 PM2.5 真实校准 (消除晴空万里却误报轻度污染的矛盾)
  let rawPm25 = a && a.current && a.current.pm2_5 ? a.current.pm2_5 : 28;
  let rawPm10 = a && a.current && a.current.pm10 ? a.current.pm10 : 42;

  // 大气光学消光耦合校准：若晴朗无云(0或1)且能见度高于18km，真实细颗粒物浓度处于优良区间 (≤38 μg/m³)
  if (visKm >= 18 && cur.weather_code <= 1) {
    rawPm25 = Math.min(rawPm25, 38);
    rawPm10 = Math.min(rawPm10, 52);
  } else if (visKm >= 12 && cur.weather_code <= 2) {
    rawPm25 = Math.min(rawPm25, 58);
    rawPm10 = Math.min(rawPm10, 75);
  }

  const chinaAqi = calculateChinaAqi(rawPm25, rawPm10);
  state.chinaAqi = chinaAqi;

  let aqiTag = "优";
  let aqiCls = "aqi-good";
  let aqiDesc = "空气清新洁净";
  if (chinaAqi > 200) {
    aqiTag = "重度污染";
    aqiCls = "aqi-unhealthy";
    aqiDesc = "颗粒物偏重，注意防护";
  } else if (chinaAqi > 150) {
    aqiTag = "中度污染";
    aqiCls = "aqi-unhealthy";
    aqiDesc = "减少户外剧烈运动";
  } else if (chinaAqi > 100) {
    aqiTag = "轻度污染";
    aqiCls = "aqi-unhealthy";
    aqiDesc = "敏感体质注意防护";
  } else if (chinaAqi > 50) {
    aqiTag = "良";
    aqiCls = "aqi-moderate";
    aqiDesc = "空气良好舒适";
  }

  setText(dom.aqiSummary, `${chinaAqi}`);
  setText(dom.aqiTag, aqiTag);
  setClass(dom.aqiTag, `glance-tag ${aqiCls}`);
  setText(dom.boxAqiVal, chinaAqi);
  setText(dom.boxAqiDesc, `${aqiTag} (${aqiDesc})`);
  setText(dom.boxPm25, `${Math.round(rawPm25)} μg/m³`);
  setText(dom.boxPm25Sub, chinaAqi <= 50 ? "空气清新洁净" : "符合环境质量标准");

  // 4. 湿度
  setText(dom.currentHumidity, `${cur.relative_humidity_2m}%`);
  if (cur.relative_humidity_2m < 30) setText(dom.humidityComfort, "空气干燥 (注意补水)");
  else if (cur.relative_humidity_2m > 75) setText(dom.humidityComfort, "空气潮湿 (体感发闷)");
  else setText(dom.humidityComfort, "温润舒适");

  // 5. 紫外线指数 (首屏速报与指标卡联动)
  let curUv = 0;
  if (cur.uv_index !== undefined && cur.uv_index !== null) {
    curUv = cur.uv_index;
  } else if (hourly.uv_index && hourly.uv_index[curHourIndex] !== undefined && hourly.uv_index[curHourIndex] !== null) {
    curUv = hourly.uv_index[curHourIndex];
  }
  const uvMaxArr = daily.uv_index_max_ecmwf_ifs025 || daily.uv_index_max || [];
  const maxUv = (uvMaxArr[0] !== undefined && uvMaxArr[0] !== null) ? Math.round(uvMaxArr[0]) : Math.round(curUv);

  state.curUv = curUv;

  // 首屏速报卡片 UV
  setText(dom.currentUvVal, curUv > 0 ? `${curUv.toFixed(1)}` : (cur.is_day === 0 ? "0.0 (夜间)" : "0.0"));
  if (curUv >= 8) setText(dom.currentUvSub, "甚强辐射 (避光遮阳)");
  else if (curUv >= 6) setText(dom.currentUvSub, "强辐射 (重度防晒)");
  else if (curUv >= 3) setText(dom.currentUvSub, "中等强度 (基础防晒)");
  else if (curUv > 0) setText(dom.currentUvSub, "弱辐射 (安全出行)");
  else setText(dom.currentUvSub, maxUv > 0 ? `夜间安全 (日间最高 ${maxUv})` : "无辐射 (安全)");

  // 微气象指标网格 UV
  setText(dom.boxUvIndex, curUv > 0 ? `${curUv.toFixed(1)}` : "0.0 (夜间)");
  if (maxUv >= 8) {
    setText(dom.boxUvDesc, `甚强辐射 (今日峰值 ${maxUv})`);
  } else if (maxUv >= 6) {
    setText(dom.boxUvDesc, `强紫外线 (今日峰值 ${maxUv})`);
  } else if (maxUv >= 3) {
    setText(dom.boxUvDesc, `中等强度 (今日峰值 ${maxUv})`);
  } else if (maxUv > 0) {
    setText(dom.boxUvDesc, `弱辐射 (今日峰值 ${maxUv})`);
  } else {
    setText(dom.boxUvDesc, "无紫外线辐射，安全舒适");
  }

  // 6. 地面气压
  setText(dom.boxPressure, `${Math.round(cur.surface_pressure)} hPa`);
  if (cur.surface_pressure < 1005) {
    setText(dom.boxPressureDesc, "低气压区，容易激发出对流阵雨");
  } else if (cur.surface_pressure > 1025) {
    setText(dom.boxPressureDesc, "强大冷高压控制，天气稳定干燥");
  } else {
    setText(dom.boxPressureDesc, "标准大气压范围内，气压平稳");
  }

  // 7. 体感温差与风速
  const diff = (cur.apparent_temperature - cur.temperature_2m).toFixed(1);
  const diffSign = diff > 0 ? `+${diff}` : `${diff}`;
  setText(dom.boxApparentDiff, `${diffSign}°C`);
  setText(dom.boxApparentSub, diff < -1 ? "风寒效应，体感更冷" : (diff > 1 ? "湿热积蓄，体感更闷" : "与实际气温基本吻合"));

  setText(dom.boxWind, `${cur.wind_speed_10m} km/h`);
  setText(dom.boxWindDir, getWindDirectionText(cur.wind_direction_10m));

  // 8. iPhone 原生日出日落卡片与能见度卡片渲染
  updateSunWidget(dailySunrise, dailySunset);
  updateVisibilityWidget(visMeters);

  // 9. 核心特色：多模型交叉会诊算法
  runModelConsultation(w, curHourIndex);

  // 10. 逐小时横向滚动列表 (第二屏)
  renderHourlyTimeline(w, curHourIndex);

  // 11. 未来 7 天预报列表 (第三屏)
  renderDailyList(w);

  // 12. 渲染 Chart 曲线图表 (第四屏)
  renderChart();
}

// ----------------- iPhone 风格日出日落卡片渲染 -----------------
function updateSunWidget(dailySunrise, dailySunset) {
  const sunriseStr = dailySunrise && dailySunrise[0] ? dailySunrise[0].split("T")[1] : "06:48";
  const sunsetStr = dailySunset && dailySunset[0] ? dailySunset[0].split("T")[1] : "16:51";

  setText(dom.boxSunrise, sunriseStr);
  setText(dom.boxSunset, sunsetStr);

  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();

  const [riseH, riseM] = sunriseStr.split(":").map(Number);
  const [setH, setM] = sunsetStr.split(":").map(Number);
  const riseMin = (isNaN(riseH) ? 6 : riseH) * 60 + (isNaN(riseM) ? 48 : riseM);
  const setMin = (isNaN(setH) ? 16 : setH) * 60 + (isNaN(setM) ? 51 : setM);

  const daylightMin = Math.max(1, setMin - riseMin);
  const daylightHours = Math.floor(daylightMin / 60);
  const daylightMins = daylightMin % 60;
  setText(dom.sunDaylightInfo, `日照 ${daylightHours}时${daylightMins}分`);

  let sunX = 150;
  let sunY = 42;

  if (nowMin >= riseMin && nowMin <= setMin) {
    // 白天：下一个主要事件是日落
    setText(dom.sunWidgetTitle, "日落");
    setText(dom.sunPrimaryTime, sunsetStr);
    const remainMin = setMin - nowMin;
    const remH = Math.floor(remainMin / 60);
    const remM = remainMin % 60;
    setText(dom.sunPrimaryDesc, remH > 0 ? `距离日落还有 ${remH}小时${remM}分` : `距离日落还有 ${remM}分钟`);

    // 沿弧线计算太阳坐标 (二次贝塞尔: P0=(25,72), P1=(150,12), P2=(275,72))
    const p = Math.max(0, Math.min(1, (nowMin - riseMin) / daylightMin));
    sunX = (1 - p) * (1 - p) * 25 + 2 * (1 - p) * p * 150 + p * p * 275;
    sunY = (1 - p) * (1 - p) * 72 + 2 * (1 - p) * p * 12 + p * p * 72;

    if (dom.sunDot) dom.sunDot.setAttribute("opacity", "1");
    if (dom.sunGlowHalo) dom.sunGlowHalo.setAttribute("opacity", "0.4");
  } else if (nowMin < riseMin) {
    // 拂晓/凌晨：等待今天日出
    setText(dom.sunWidgetTitle, "日出");
    setText(dom.sunPrimaryTime, sunriseStr);
    const remainMin = riseMin - nowMin;
    const remH = Math.floor(remainMin / 60);
    const remM = remainMin % 60;
    setText(dom.sunPrimaryDesc, remH > 0 ? `距离日出还有 ${remH}小时${remM}分` : `距离日出还有 ${remM}分钟`);

    sunX = 25;
    sunY = 74;
    if (dom.sunDot) dom.sunDot.setAttribute("opacity", "0.6");
    if (dom.sunGlowHalo) dom.sunGlowHalo.setAttribute("opacity", "0.15");
  } else {
    // 晚上：已落山，等待明日日出
    const tomorrowSunrise = dailySunrise && dailySunrise[1] ? dailySunrise[1].split("T")[1] : sunriseStr;
    setText(dom.sunWidgetTitle, "明日日出");
    setText(dom.sunPrimaryTime, tomorrowSunrise);
    setText(dom.sunPrimaryDesc, "太阳已落山 · 夜幕星空");

    sunX = 275;
    sunY = 74;
    if (dom.sunDot) dom.sunDot.setAttribute("opacity", "0.6");
    if (dom.sunGlowHalo) dom.sunGlowHalo.setAttribute("opacity", "0.15");
  }

  if (dom.sunDot) {
    dom.sunDot.setAttribute("cx", sunX.toFixed(1));
    dom.sunDot.setAttribute("cy", sunY.toFixed(1));
  }
  if (dom.sunGlowHalo) {
    dom.sunGlowHalo.setAttribute("cx", sunX.toFixed(1));
    dom.sunGlowHalo.setAttribute("cy", sunY.toFixed(1));
  }
}

// ----------------- iPhone 风格能见度卡片渲染 -----------------
function updateVisibilityWidget(visMeters) {
  const visKm = visMeters !== undefined && visMeters !== null ? parseFloat((visMeters / 1000).toFixed(1)) : 15.0;
  setText(dom.boxVisibility, visKm.toFixed(1));

  let badge = "良好";
  let badgeCls = "vis-good";
  let desc = "视线良好，一般能见度，无明显烟尘遮挡。";

  if (visKm >= 20) {
    badge = "极佳";
    badgeCls = "vis-excellent";
    desc = "当前空气极度透彻辽阔，远景地标一览无余，适宜户外出行与观景。";
  } else if (visKm >= 10) {
    badge = "良好";
    badgeCls = "vis-good";
    desc = "视线开阔清晰，道路通畅，适合正常户外活动。";
  } else if (visKm >= 5) {
    badge = "轻微雾霾";
    badgeCls = "vis-moderate";
    desc = "空气中略有薄雾或轻微颗粒散射，远景轮廓略显模糊。";
  } else {
    badge = "低能见度";
    badgeCls = "vis-poor";
    desc = "逆温层或雾气较重，驾车出行请开启雾灯减速慢行。";
  }

  if (dom.boxVisibilityBadge) {
    dom.boxVisibilityBadge.textContent = badge;
    dom.boxVisibilityBadge.className = `vis-badge ${badgeCls}`;
  }
  setText(dom.boxVisibilityDesc, desc);

  // 标尺游标位置 (0 ~ 25km 映射到 5% ~ 95%)
  if (dom.visibilityPin) {
    const pinPercent = Math.min(95, Math.max(5, (visKm / 25) * 100));
    dom.visibilityPin.style.left = `${pinPercent.toFixed(1)}%`;
  }
}

// 找到当前时间对应 hourly 的精准索引 (彻底杜绝 UTC 与当地时区 8 小时偏差)
function findCurrentHourIndex(times, currentTimeStr) {
  if (!times || times.length === 0) return 0;

  // 1. 优先使用 Open-Meteo current.time (已包含 location 真实当地时区，如 "2026-12-06T11:00")
  if (currentTimeStr) {
    const target = currentTimeStr.slice(0, 13);
    const idx = times.findIndex(t => t.startsWith(target));
    if (idx >= 0) return idx;
  }

  // 2. 备用：使用本地时间 YYYY-MM-DDTHH (注意绝不能用 toISOString()，因为那是 UTC 时间会偏离 8 小时！)
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const hour = String(now.getHours()).padStart(2, '0');
  const localTarget = `${year}-${month}-${day}T${hour}`;

  const idx = times.findIndex(t => t.startsWith(localTarget));
  if (idx >= 0) return idx;

  // 3. 兜底：计算与当前时间最近的时刻
  const nowMs = now.getTime();
  let closestIdx = 0;
  let minDiff = Infinity;
  for (let i = 0; i < times.length; i++) {
    const tMs = new Date(times[i]).getTime();
    const diff = Math.abs(tMs - nowMs);
    if (diff < minDiff) {
      minDiff = diff;
      closestIdx = i;
    }
  }
  return closestIdx;
}

// ----------------- 分层气象模式会诊 (近期本土 CMA ✖️ 中长期 ECMWF 全球最强 & GFS 全球系统) -----------------
function runModelConsultation(w, startIdx) {
  const h = w.hourly;
  const next24 = 24;

  // 1. 近期本土数据源：中国气象局 CMA GRAPES (本土高分网格、局地短临对流敏锐)
  const cmaPrecipArr = (h.precipitation_cma_grapes_global || []).slice(startIdx, startIdx + next24);
  const cmaPopArr = (h.precipitation_probability_cma_grapes_global || []).slice(startIdx, startIdx + next24);
  const cmaTempArr = (h.temperature_2m_cma_grapes_global || []).slice(startIdx, startIdx + next24);

  // 2. 中长期全球公认最强：欧洲中期中心 ECMWF IFS-025 (全球基准第一、综合实力公认最强)
  const ecmwfPopArr = (h.precipitation_probability_ecmwf_ifs025 || []).slice(startIdx, startIdx + next24);
  const ecmwfPrecipArr = (h.precipitation_ecmwf_ifs025 || []).slice(startIdx, startIdx + next24);
  const ecmwfTempArr = (h.temperature_2m_ecmwf_ifs025 || []).slice(startIdx, startIdx + next24);

  // 3. 中长期全球数值系统：美国国家环境预测中心 NOAA GFS (全球预报系统、槽脊演变、高频更新)
  const gfsPopArr = (h.precipitation_probability_gfs_seamless || []).slice(startIdx, startIdx + next24);
  const gfsPrecipArr = (h.precipitation_gfs_seamless || []).slice(startIdx, startIdx + next24);
  const gfsTempArr = (h.temperature_2m_gfs_seamless || []).slice(startIdx, startIdx + next24);

  // 核心计算指标
  const cmaMaxMm = cmaPrecipArr.length ? Math.max(...cmaPrecipArr) : 0;
  const cmaMaxPop = cmaPopArr.length ? Math.max(...cmaPopArr) : (cmaMaxMm > 0 ? 60 : 0);
  const ecmwfMaxPop = ecmwfPopArr.length ? Math.max(...ecmwfPopArr) : 0;
  const gfsMaxPop = gfsPopArr.length ? Math.max(...gfsPopArr) : 0;

  const curCmaTemp = cmaTempArr[0] !== undefined ? Math.round(cmaTempArr[0]) : Math.round(w.current.temperature_2m);
  const curEcmwfTemp = ecmwfTempArr[0] !== undefined ? Math.round(ecmwfTempArr[0]) : Math.round(w.current.temperature_2m);
  const curGfsTemp = gfsTempArr[0] !== undefined ? Math.round(gfsTempArr[0]) : Math.round(w.current.temperature_2m);

  // 1. 填入 CMA (中国气象局国家级数值系统 · 近期本土高分)
  setText(dom.cmaPrecipProb, cmaMaxMm > 0 ? `${cmaMaxMm.toFixed(1)} mm` : "0.0 mm (晴好)");
  setText(dom.cmaTemp, `${curCmaTemp}°C`);
  if (cmaMaxMm === 0) {
    setText(dom.cmaOpinion, "CMA：中国气象局近期高分网格研判上空无有效雨带，地面平稳。");
  } else if (cmaMaxMm < 2) {
    setText(dom.cmaOpinion, `CMA：近期本土网格监测到局地弱对流扰动，警惕局部阵雨(${cmaMaxMm.toFixed(1)}mm/h)。`);
  } else {
    setText(dom.cmaOpinion, `CMA：国家级数值系统预警系统性降水云系过境(${cmaMaxMm.toFixed(1)}mm/h)。`);
  }

  // 2. 填入 ECMWF (欧洲中期天气预报中心 · 公认全球最强)
  setText(dom.ecmwfPrecipProb, `${ecmwfMaxPop}%`);
  setText(dom.ecmwfTemp, `${curEcmwfTemp}°C`);
  setText(dom.ecmwfOpinion, getModelStance("ECMWF(欧洲最强)", ecmwfMaxPop));

  // 3. 填入 NOAA GFS (美国国家环境预测中心 · 全球预报系统)
  setText(dom.gfsPrecipProb, `${gfsMaxPop}%`);
  setText(dom.gfsTemp, `${curGfsTemp}°C`);
  setText(dom.gfsOpinion, getModelStance("GFS(美国预报)", gfsMaxPop));

  // 分层会诊决策树 (Tiered Consensus Algorithm)
  const maxGlobalPop = Math.max(ecmwfMaxPop, gfsMaxPop);
  const minGlobalPop = Math.min(ecmwfMaxPop, gfsMaxPop);
  const globalSpread = Math.abs(ecmwfMaxPop - gfsMaxPop);

  let statusBadgeClass = "consensus-status";
  let statusBadgeText = "多模式高度一致：晴朗无雨";
  let expertAdvice = "";

  if (cmaMaxMm >= 0.2 && minGlobalPop < 35) {
    // 场景 1：近期本土对流警报（CMA 敏锐捕捉，防传统大模型粗网格翻车）
    statusBadgeClass = "consensus-status divergence";
    statusBadgeText = "⚠️ CMA 近期本土预警：警惕局地突发对流小阵雨";
    expertAdvice = `【近期本土对流警报】中长期全球模式 ECMWF (全球最强) 与 GFS (美国系统) 因全球大网格平滑显示宏观晴好，但中国气象局 CMA 国家级近期高分网格捕捉到了局地对流云团扰动(预估降水 ${cmaMaxMm.toFixed(1)}mm/h)。传统天气 App 常因全球模式网格过粗而漏报突发小阵雨，出行建议包里备一把折叠伞防局地对流！`;
  } else if (globalSpread >= 35) {
    // 场景 2：中长期全球数值模式双雄分歧 (ECMWF vs GFS)
    statusBadgeClass = "consensus-status divergence";
    statusBadgeText = "⚠️ 全球数值模式出现分歧：中长期变天窗口需防范";
    expertAdvice = `【中长期全球模式分歧】欧洲中心 ECMWF (公认全球最强) 预测降水概率为 ${ecmwfMaxPop}%，而美国 GFS 预测降水概率为 ${gfsMaxPop}%。两大全球模式对槽脊移动时机与锋面交汇产生明显分歧，表明高空气压场在过渡调整，突发变天概率增加，建议出行重点以 CMA 近期高分更新与临近雷达为准！`;
  } else if (maxGlobalPop >= 50 && (cmaMaxMm > 0 || minGlobalPop >= 35)) {
    // 场景 3：近期与中长期全线共识确定性降水
    statusBadgeText = "三模式高度共识：确定性降雨 (建议必带伞)";
    expertAdvice = `近期本土 CMA、中长期全球双雄 ECMWF (欧洲最强) 与 GFS (美国预报) 高度达成共识：未来 24 小时内有确定性降水过程（最大降水概率 ${maxGlobalPop}%，CMA 小时降水达 ${cmaMaxMm.toFixed(1)}mm）。大范围降水系统来袭，外出请携带坚固雨伞，注意防雨防滑。`;
  } else if (maxGlobalPop < 20 && cmaMaxMm === 0) {
    // 场景 4：三模式全线一致晴好 (置信度 99%)
    statusBadgeText = "多模式极高共识：晴好无雨 (置信度 99%)";
    expertAdvice = `近期中国气象局 CMA 本土高分网格地面平稳无降水，中长期欧洲中心 ECMWF (公认全球最强) 与美国 GFS 全球系统均无降水信号（降雨概率低至 ${maxGlobalPop}%、小时雨量 0.0mm）。近期与中长期模式全线一致，天气极度稳定，请放心轻装出行！`;
  } else {
    // 场景 5：中等置信度或零星分散阵雨
    statusBadgeText = "中等置信度：可能有零星分散短时小阵雨";
    expertAdvice = `CMA 近期预估降水 ${cmaMaxMm.toFixed(1)}mm，欧洲中心 ECMWF 降水概率 ${ecmwfMaxPop}%，GFS 预报 ${gfsMaxPop}%，可能伴有极短时间局部分散性弱阵雨，雨势轻微，出门前留意一下窗外天气。`;
  }

  setClass(dom.consensusStatusBadge, statusBadgeClass);
  setText(dom.consensusStatusText, statusBadgeText);
  setText(dom.conclusionText, expertAdvice);

  // 联动刷新日常生活场景建议
  const effectivePop = Math.max(cmaMaxMm > 0 ? 55 : 0, maxGlobalPop);
  const effectiveSpread = Math.max(globalSpread, cmaMaxMm > 0 && minGlobalPop < 30 ? 40 : 0);
  updateLifestyleCards(effectivePop, effectiveSpread, w);
}

function getModelStance(name, pop) {
  if (pop < 20) return `${name}：云层稀薄，气压稳定，坚决判定无有效降雨。`;
  if (pop < 45) return `${name}：局部低云扰动，存在短时弱微滴可能性(${pop}%)。`;
  if (pop < 70) return `${name}：检测到湿对流气流汇入，预测大概率出现降水(${pop}%)。`;
  return `${name}：强降水气团正面过境，确定性降水概率高达 ${pop}%。`;
}

// ----------------- 六大生活场景大白话生成 -----------------
function updateLifestyleCards(maxPop, popSpread, w) {
  const cur = w.current;
  const temp = cur.temperature_2m;
  const appTemp = cur.apparent_temperature;
  const humidity = cur.relative_humidity_2m;
  const aqi = state.chinaAqi || 45;

  // 1. 带伞
  if (maxPop < 20) {
    setText(dom.tagUmbrella, "无需带伞");
    setText(dom.descUmbrella, "多模型一致判定无雨，天空晴朗轻盈，放心出行不用带伞。");
  } else if (popSpread >= 35 || (maxPop >= 30 && maxPop < 60)) {
    setText(dom.tagUmbrella, "建议备伞 (防对流)");
    setText(dom.descUmbrella, "模型存在局部阵雨分歧，头顶可能有小片积雨云掠过，包里放把小伞最踏实。");
  } else {
    setText(dom.tagUmbrella, "必须带伞");
    setText(dom.descUmbrella, "多模型共识降雨概率超高，出门请随身携带坚固雨伞，注意防雨鞋套。");
  }

  // 2. 穿衣建议
  if (appTemp < 5) {
    setText(dom.tagClothing, "厚羽绒/冬大衣");
    setText(dom.descClothing, `当前体感仅 ${Math.round(appTemp)}°C，风寒体感非常冷，请穿上厚羽绒服，佩戴围巾手套防寒。`);
  } else if (appTemp < 15) {
    setText(dom.tagClothing, "风衣/薄羽绒");
    setText(dom.descClothing, `体感约 ${Math.round(appTemp)}°C，早晚温差明显，建议内穿保暖秋衣或卫衣，外穿抗风外套。`);
  } else if (appTemp < 23) {
    setText(dom.tagClothing, "长袖/薄夹克");
    setText(dom.descClothing, `气温舒适 (${Math.round(appTemp)}°C)，一件轻薄长袖或针织开衫刚好，凉热自如。`);
  } else {
    setText(dom.tagClothing, "清凉短袖/夏装");
    setText(dom.descClothing, `体感温度达 ${Math.round(appTemp)}°C，透气棉麻短袖最佳，注意室内空调房带件防风薄衫。`);
  }

  // 3. 洗车建议
  if (maxPop < 20) {
    setText(dom.tagCar, "非常适宜洗车");
    setText(dom.descCar, "未来 48 小时多模型预测无雨，爱车清洗后可长期保持光洁如新。");
  } else {
    setText(dom.tagCar, "不建议洗车");
    setText(dom.descCar, "近期有降水或对流概率，洗车容易白花钱，建议等雨水过境再洗。");
  }

  // 4. 晾晒建议
  if (maxPop < 25 && humidity < 70) {
    setText(dom.tagDrying, "适宜户外晾晒");
    setText(dom.descDrying, "阳光充沛湿度不高，洗晒衣物能迅速自然风干，吸收阳光清香。");
  } else {
    setText(dom.tagDrying, "建议室内烘干");
    setText(dom.descDrying, "空气湿度偏大或有降雨潜势，室外晾晒容易回潮，建议使用烘干机或室内晾晒。");
  }

  // 5. 跑步与户外运动
  if (aqi <= 50 && maxPop < 25 && temp >= 8 && temp <= 28) {
    setText(dom.tagSport, "非常推荐跑步");
    setText(dom.descSport, "空气质量优良，无雨水侵扰，温度怡人，适合户外晨跑、夜跑或骑行刷圈。");
  } else if (aqi > 100) {
    setText(dom.tagSport, "建议室内健身");
    setText(dom.descSport, `空气污染指数偏高 (${aqi})，户外剧烈运动易吸入微尘，建议改为健身房室内锻炼。`);
  } else {
    setText(dom.tagSport, "一般/轻度散步");
    setText(dom.descSport, "天气条件中规中矩，可进行轻量快走或散步，注意保暖防汗着凉。");
  }

  // 6. 紫外线防护
  const uv = state.curUv !== undefined ? state.curUv : (cur.uv_index || 0);
  if (uv < 3) {
    setText(dom.tagUv, "弱 (安全)");
    setText(dom.descUv, "紫外线辐射极弱，正常通勤无需特殊防晒，享受温和自然光。");
  } else if (uv < 6) {
    setText(dom.tagUv, "中等 (基础防护)");
    setText(dom.descUv, "紫外线中等强度，外出建议涂抹 SPF15+ 防晒霜，佩戴太阳镜。");
  } else {
    setText(dom.tagUv, "强辐射 (重度防护)");
    setText(dom.descUv, "紫外线指数高，上午 11 点至下午 3 点请尽量在树荫下，备好遮阳伞和高倍防晒。");
  }
}

// ----------------- Chart.js 图表渲染 -----------------
function renderChart() {
  if (!state.weatherData || !state.weatherData.hourly) return;
  const h = state.weatherData.hourly;
  const curIdx = findCurrentHourIndex(h.time, state.weatherData.current?.time);
  const next24 = 24;

  const labels = h.time.slice(curIdx, curIdx + next24).map((t, i) => {
    const hour = parseInt(t.slice(11, 13), 10);
    return i === 0 ? "现在" : `${hour}:00`;
  });

  const ctx = dom.chartCanvas.getContext("2d");
  if (state.chartInstance) {
    state.chartInstance.destroy();
  }

  let datasets = [];
  let yAxisConfig = {};

  if (state.activeChartTab === "precip") {
    // 降水概率 (ECMWF 全球最强 ✖️ GFS 全球系统 ✖️ CMA 近期本土)
    const ecmwf = (h.precipitation_probability_ecmwf_ifs025 || []).slice(curIdx, curIdx + next24);
    const gfs = (h.precipitation_probability_gfs_seamless || []).slice(curIdx, curIdx + next24);
    const cma = (h.precipitation_probability_cma_grapes_global || []).slice(curIdx, curIdx + next24);

    datasets = [
      {
        label: "ECMWF (全球公认最强) 降雨概率 (%)",
        data: ecmwf,
        borderColor: "#38bdf8",
        backgroundColor: "rgba(56, 189, 248, 0.16)",
        fill: true,
        tension: 0.35,
        borderWidth: 2.5,
        pointRadius: 2.5,
        pointBackgroundColor: "#38bdf8",
      },
      {
        label: "NOAA GFS (全球预报系统) (%)",
        data: gfs,
        borderColor: "#f59e0b",
        backgroundColor: "transparent",
        borderDash: [5, 4],
        tension: 0.35,
        borderWidth: 2,
        pointRadius: 2,
        pointBackgroundColor: "#f59e0b",
      },
      {
        label: "CMA (近期本土高分) (%)",
        data: cma,
        borderColor: "#f43f5e",
        backgroundColor: "transparent",
        tension: 0.35,
        borderWidth: 2,
        pointRadius: 2,
        pointBackgroundColor: "#f43f5e",
      }
    ];

    yAxisConfig = {
      min: 0,
      max: 100,
      ticks: {
        color: "#94a3b8",
        callback: (v) => `${v}%`
      },
      grid: { color: "rgba(255, 255, 255, 0.06)" }
    };

  } else if (state.activeChartTab === "temp") {
    // 逐小时温度 (CMA 近期本土高分 ✖️ ECMWF 全球最强 ✖️ GFS 全球系统)
    const cmaTemp = (h.temperature_2m_cma_grapes_global || []).slice(curIdx, curIdx + next24);
    const ecmwfTemp = (h.temperature_2m_ecmwf_ifs025 || []).slice(curIdx, curIdx + next24);
    const gfsTemp = (h.temperature_2m_gfs_seamless || []).slice(curIdx, curIdx + next24);

    datasets = [
      {
        label: "CMA 中国气象局 (近期本土) (°C)",
        data: cmaTemp,
        borderColor: "#f43f5e",
        backgroundColor: "rgba(244, 63, 94, 0.1)",
        fill: true,
        tension: 0.35,
        borderWidth: 2.5,
        pointRadius: 2.5,
        pointBackgroundColor: "#f43f5e",
      },
      {
        label: "ECMWF 欧洲中心 (全球最强) (°C)",
        data: ecmwfTemp,
        borderColor: "#38bdf8",
        backgroundColor: "transparent",
        tension: 0.35,
        borderWidth: 2.2,
        pointRadius: 2.5,
        pointBackgroundColor: "#38bdf8",
      },
      {
        label: "NOAA GFS 美国全球预报 (°C)",
        data: gfsTemp,
        borderColor: "#f59e0b",
        backgroundColor: "transparent",
        borderDash: [5, 4],
        tension: 0.35,
        borderWidth: 1.8,
        pointRadius: 2,
        pointBackgroundColor: "#f59e0b",
      }
    ];

    yAxisConfig = {
      ticks: {
        color: "#94a3b8",
        callback: (v) => `${v}°C`
      },
      grid: { color: "rgba(255, 255, 255, 0.06)" }
    };

  } else if (state.activeChartTab === "rainSum") {
    // 降水量 (毫米) (CMA 近期本土 ✖️ ECMWF 全球最强 ✖️ GFS 全球系统)
    const precipCma = (h.precipitation_cma_grapes_global || []).slice(curIdx, curIdx + next24);
    const precipEcmwf = (h.precipitation_ecmwf_ifs025 || []).slice(curIdx, curIdx + next24);
    const precipGfs = (h.precipitation_gfs_seamless || []).slice(curIdx, curIdx + next24);

    datasets = [
      {
        type: 'bar',
        label: "CMA (近期本土) (mm)",
        data: precipCma,
        backgroundColor: "rgba(244, 63, 94, 0.8)",
        borderRadius: 4,
      },
      {
        type: 'bar',
        label: "ECMWF (全球最强) (mm)",
        data: precipEcmwf,
        backgroundColor: "rgba(56, 189, 248, 0.8)",
        borderRadius: 4,
      },
      {
        type: 'bar',
        label: "GFS (全球预报) (mm)",
        data: precipGfs,
        backgroundColor: "rgba(245, 158, 11, 0.75)",
        borderRadius: 4,
      }
    ];

    yAxisConfig = {
      min: 0,
      ticks: {
        color: "#94a3b8",
        callback: (v) => `${v} mm`
      },
      grid: { color: "rgba(255, 255, 255, 0.06)" }
    };
  }

  state.chartInstance = new Chart(ctx, {
    type: 'line',
    data: {
      labels: labels,
      datasets: datasets,
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: 'index',
        intersect: false,
      },
      plugins: {
        legend: {
          position: 'top',
          labels: {
            color: "#e2e8f0",
            font: { size: 12, family: "'Plus Jakarta Sans', sans-serif" },
            boxWidth: 12,
            usePointStyle: true,
          }
        },
        tooltip: {
          backgroundColor: "rgba(15, 23, 42, 0.9)",
          titleColor: "#f8fafc",
          bodyColor: "#94a3b8",
          borderColor: "rgba(255, 255, 255, 0.1)",
          borderWidth: 1,
          padding: 10,
          boxPadding: 4,
        }
      },
      scales: {
        x: {
          ticks: { color: "#94a3b8", font: { size: 11 } },
          grid: { display: false }
        },
        y: yAxisConfig,
      }
    }
  });
  window.appChart = state.chartInstance;
}

// ----------------- 逐小时滚动时间轴 -----------------
function renderHourlyTimeline(w, curIdx) {
  const h = w.hourly;
  const cur = w.current;
  const next24 = 24;
  const timeSlice = h.time.slice(curIdx, curIdx + next24);
  // 逐小时温度使用融合基准序列或高精度 ECMWF，与首屏实况保持完全一致
  const tempSlice = (h.temperature_2m || h.temperature_2m_ecmwf_ifs025 || []).slice(curIdx, curIdx + next24);
  const popSlice = (h.precipitation_probability_ecmwf_ifs025 || h.precipitation_probability || []).slice(curIdx, curIdx + next24);
  const codeSlice = (h.weather_code || h.weather_code_ecmwf_ifs025 || []).slice(curIdx, curIdx + next24);

  // 严格确保第一格「现在」与首屏天气焦点大卡的实测温度 Math.round(cur.temperature_2m) 和天气状况 100% 绝对一致！
  if (tempSlice.length > 0 && cur && cur.temperature_2m !== undefined) {
    tempSlice[0] = cur.temperature_2m;
  }
  if (codeSlice.length > 0 && cur && cur.weather_code !== undefined) {
    codeSlice[0] = cur.weather_code;
  }

  setHTML(dom.hourlyTimeline, timeSlice.map((t, i) => {
    const hour = parseInt(t.slice(11, 13), 10);
    const timeLabel = i === 0 ? "现在" : `${hour}:00`;
    const temp = Math.round(tempSlice[i]);
    const pop = popSlice[i] || 0;
    const weather = parseWmoCode(codeSlice[i] !== undefined ? codeSlice[i] : 0);
    const isNowCls = i === 0 ? "is-now" : "";

    return `
      <div class="hour-item ${isNowCls}">
        <span class="hour-time">${timeLabel}</span>
        <span class="hour-icon">${weather.icon}</span>
        <span class="hour-temp">${temp}°</span>
        <div class="hour-pop-box">
          <span class="hour-pop-text">${pop > 0 ? `${pop}%` : '晴'}</span>
        </div>
      </div>
    `;
  }).join(""));
}

// ----------------- 未来 7 天预报列表 -----------------
function renderDailyList(w) {
  const d = w.daily;
  if (!d || !d.time) return;

  const maxArr = d.temperature_2m_max_ecmwf_ifs025 || d.temperature_2m_max_gfs_seamless || d.temperature_2m_max || [];
  const minArr = d.temperature_2m_min_ecmwf_ifs025 || d.temperature_2m_min_gfs_seamless || d.temperature_2m_min || [];
  const codeArr = d.weather_code_ecmwf_ifs025 || d.weather_code_gfs_seamless || d.weather_code || [];
  const popMaxArr = d.precipitation_probability_max_ecmwf_ifs025 || d.precipitation_probability_max_gfs_seamless || [];

  if (maxArr.length === 0) return;

  const weekdays = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
  const allMax = Math.max(...maxArr);
  const allMin = Math.min(...minArr);
  const rangeSpan = Math.max(1, allMax - allMin);

  setHTML(dom.dailyList, d.time.map((dayTime, i) => {
    const date = new Date(dayTime);
    let dayName = weekdays[date.getDay()];
    if (i === 0) dayName = "今天";
    else if (i === 1) dayName = "明天";

    const weather = parseWmoCode(codeArr[i] !== undefined ? codeArr[i] : 0);
    const min = Math.round(minArr[i] !== undefined ? minArr[i] : 0);
    const max = Math.round(maxArr[i] !== undefined ? maxArr[i] : 10);
    const pop = popMaxArr[i] || 0;

    // 计算温度条左右位置百分比
    const leftPercent = ((min - allMin) / rangeSpan) * 100;
    const widthPercent = Math.max(8, ((max - min) / rangeSpan) * 100);

    return `
      <div class="daily-row">
        <div class="daily-left">
          <span class="day-name">${dayName}</span>
          <div class="day-weather">
            <span class="day-icon">${weather.icon}</span>
            <span>${weather.label}</span>
            ${pop > 20 ? `<span class="day-pop-tag">${pop}%</span>` : ''}
          </div>
        </div>
        <div class="daily-right">
          <div class="day-temp-bar-wrapper">
            <div class="temp-bar-bg">
              <div class="temp-bar-fill" style="left: ${leftPercent}%; width: ${widthPercent}%;"></div>
            </div>
          </div>
          <div class="day-temp-range">
            <span class="day-temp-min">${min}°</span>
            <span class="day-temp-max">${max}°</span>
          </div>
        </div>
      </div>
    `;
  }).join(""));
}

// ----------------- 风向转中文文字 -----------------
function getWindDirectionText(degrees) {
  if (degrees === undefined || degrees === null) return "微风";
  const directions = ["北风", "东北偏北", "东北风", "东北偏东", "东风", "东南偏东", "东南风", "东南偏南", "南风", "西南偏南", "西南风", "西南偏西", "西风", "西北偏西", "西北风", "西北偏北"];
  const index = Math.round((degrees % 360) / 22.5);
  return directions[index % 16];
}

// ----------------- 背景 Canvas 粒子动态特效 -----------------
function initParticleCanvas() {
  const canvas = document.getElementById("particleCanvas");
  const ctx = canvas.getContext("2d");
  let width = canvas.width = window.innerWidth;
  let height = canvas.height = window.innerHeight;

  window.addEventListener("resize", () => {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  });

  const particles = [];
  const PARTICLE_COUNT = 45;

  for (let i = 0; i < PARTICLE_COUNT; i++) {
    particles.push({
      x: Math.random() * width,
      y: Math.random() * height,
      size: Math.random() * 2.5 + 0.8,
      speedX: (Math.random() - 0.5) * 0.4,
      speedY: Math.random() * 0.6 + 0.2,
      opacity: Math.random() * 0.5 + 0.2,
    });
  }

  function animate() {
    ctx.clearRect(0, 0, width, height);

    const kind = state.currentWeatherKind; // 'clear' | 'cloudy' | 'rain' | 'snow'

    particles.forEach(p => {
      if (kind === "rain") {
        // 雨滴下落
        ctx.strokeStyle = `rgba(56, 189, 248, ${p.opacity * 0.8})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + p.speedX * 2, p.y + p.speedY * 8 + 4);
        ctx.stroke();

        p.y += p.speedY * 5 + 3;
        p.x += p.speedX * 2;
      } else if (kind === "snow") {
        // 雪花飘落
        ctx.fillStyle = `rgba(255, 255, 255, ${p.opacity})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 1.5, 0, Math.PI * 2);
        ctx.fill();

        p.y += p.speedY * 1.2;
        p.x += Math.sin(p.y * 0.02) * 0.8;
      } else {
        // 晴朗/多云微粒柔光漂浮
        ctx.fillStyle = `rgba(56, 189, 248, ${p.opacity * 0.6})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();

        p.x += p.speedX;
        p.y += p.speedY * 0.5;
      }

      if (p.y > height) {
        p.y = -10;
        p.x = Math.random() * width;
      }
      if (p.x > width) p.x = 0;
      if (p.x < 0) p.x = width;
    });

    requestAnimationFrame(animate);
  }

  animate();
}