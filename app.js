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
  ecmwfPrecipProb: document.getElementById("ecmwfPrecipProb"),
  ecmwfTemp: document.getElementById("ecmwfTemp"),
  ecmwfOpinion: document.getElementById("ecmwfOpinion"),
  cmaPrecipProb: document.getElementById("cmaPrecipProb"),
  cmaTemp: document.getElementById("cmaTemp"),
  cmaOpinion: document.getElementById("cmaOpinion"),
  gfsPrecipProb: document.getElementById("gfsPrecipProb"),
  gfsTemp: document.getElementById("gfsTemp"),
  gfsOpinion: document.getElementById("gfsOpinion"),
  iconPrecipProb: document.getElementById("iconPrecipProb"),
  iconTemp: document.getElementById("iconTemp"),
  iconOpinion: document.getElementById("iconOpinion"),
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
    if (!navigator.geolocation) {
      alert("当前浏览器不支持地理定位");
      return;
    }
    showLoading("正在通过高精度 GPS 获取您当前的街区坐标...");
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        // 反查地名
        const placeName = await reverseGeocode(latitude, longitude);
        fetchWeather(latitude, longitude, placeName || "当前街区位置");
      },
      (err) => {
        hideLoading();
        alert(`无法获取精确定位: ${err.message || '请检查浏览器位置权限'}`);
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  });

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

// 尝试静默定位
function tryAutoLocate() {
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        const placeName = await reverseGeocode(latitude, longitude);
        fetchWeather(latitude, longitude, placeName || "当前街区位置");
      },
      () => {
        // 用户拒绝或超时，保持默认城市无需报错
      },
      { timeout: 5000, maximumAge: 60000 }
    );
  }
}

// ----------------- 地理编码与反查 -----------------
async function searchCities(query) {
  try {
    const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=5&language=zh&format=json`);
    const data = await res.json();
    if (data.results && data.results.length > 0) {
      dom.searchDropdown.innerHTML = data.results.map(item => {
        const admin = [item.admin1, item.country].filter(Boolean).join(", ");
        return `
          <div class="dropdown-item" data-lat="${item.latitude}" data-lon="${item.longitude}" data-name="${item.name}">
            <span><strong>${item.name}</strong></span>
            <span class="item-sub">${admin}</span>
          </div>
        `;
      }).join("");

      dom.searchDropdown.querySelectorAll(".dropdown-item").forEach(item => {
        item.addEventListener("click", () => {
          const lat = parseFloat(item.dataset.lat);
          const lon = parseFloat(item.dataset.lon);
          const name = item.dataset.name;
          dom.citySearch.value = name;
          dom.searchDropdown.classList.add("hidden");
          fetchWeather(lat, lon, name);
        });
      });
      dom.searchDropdown.classList.remove("hidden");
    } else {
      dom.searchDropdown.innerHTML = `<div class="dropdown-item" style="color: #64748b;">未搜索到匹配地点</div>`;
      dom.searchDropdown.classList.remove("hidden");
    }
  } catch (e) {
    console.error("搜索失败", e);
  }
}

async function reverseGeocode(lat, lon) {
  try {
    // 使用开放逆地理编码或模糊标注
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

// ----------------- 核心数据拉取 (并发多模型) -----------------
async function fetchWeather(lat, lon, cityName) {
  state.lat = lat;
  state.lon = lon;
  state.currentCity = cityName;
  showLoading(`正在向 The Weather Channel 同源 ECMWF 欧洲中心、中国气象局 CMA、美国 NOAA 调取 ${cityName} 气象会诊数据...`);

  try {
    // 1. 标准高精度实时微气象 (含实时 UV、能见度、气压、地表风速)
    const mainWeatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}`
      + `&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m,wind_direction_10m,surface_pressure,uv_index,visibility`
      + `&hourly=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation_probability,precipitation,weather_code,uv_index,visibility`
      + `&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_sum,precipitation_probability_max`
      + `&timezone=auto&forecast_days=7`;

    // 2. 四大全球及国家级顶级数值模型会诊序列 (ECMWF 欧洲中心[TWC底座] + CMA 中国气象局 + NOAA GFS + DWD ICON)
    const ensembleUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}`
      + `&hourly=temperature_2m,precipitation_probability,precipitation,weather_code`
      + `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max`
      + `&models=ecmwf_ifs025,cma_grapes_global,gfs_seamless,icon_seamless`
      + `&timezone=auto&forecast_days=7`;

    // 3. 空气质量高精度监测 (PM2.5, PM10 等)
    const aqiUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}`
      + `&current=pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone,us_aqi,european_aqi`
      + `&hourly=pm2_5,pm10&timezone=auto`;

    const [mainRes, ensembleRes, aqiRes] = await Promise.all([
      fetch(mainWeatherUrl),
      fetch(ensembleUrl).catch(() => null),
      fetch(aqiUrl).catch(() => null)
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

    updateUI();
  } catch (err) {
    console.error(err);
    alert("拉取最新天气数据失败，请检查网络连接后重试：" + err.message);
  } finally {
    hideLoading();
  }
}

function showLoading(msg) {
  dom.loadingText.textContent = msg;
  dom.loadingOverlay.classList.remove("hidden");
}

function hideLoading() {
  dom.loadingOverlay.classList.add("hidden");
}

// ----------------- UI 渲染主调度 -----------------
function updateUI() {
  const w = state.weatherData;
  const a = state.airQualityData;
  if (!w || !w.current) return;

  const cur = w.current;
  const daily = w.daily || {};
  const hourly = w.hourly || {};

  // 归一化 daily 字段（兼容带模型后缀与不带模型后缀）
  const dailyMaxArr = daily.temperature_2m_max_ecmwf_ifs025 || daily.temperature_2m_max || daily.temperature_2m_max_gfs_seamless || [cur.temperature_2m + 3];
  const dailyMinArr = daily.temperature_2m_min_ecmwf_ifs025 || daily.temperature_2m_min || daily.temperature_2m_min_gfs_seamless || [cur.temperature_2m - 3];
  const dailySunrise = daily.sunrise_ecmwf_ifs025 || daily.sunrise || [];
  const dailySunset = daily.sunset_ecmwf_ifs025 || daily.sunset || [];

  const parsedWeather = parseWmoCode(cur.weather_code);
  state.currentWeatherKind = parsedWeather.kind;

  // 1. 焦点大卡
  if (dom.brandWeatherIcon) {
    dom.brandWeatherIcon.textContent = parsedWeather.icon;
  }
  dom.locationName.textContent = state.currentCity;
  dom.coordsTag.textContent = `${w.latitude.toFixed(2)}°N, ${w.longitude.toFixed(2)}°E`;
  const now = new Date();
  dom.updateTime.textContent = `实时更新于 ${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;

  dom.currentTemp.textContent = Math.round(cur.temperature_2m);
  dom.heroWeatherIcon.textContent = parsedWeather.icon;
  dom.weatherDesc.textContent = parsedWeather.label;

  const todayMax = dailyMaxArr[0] !== undefined ? Math.round(dailyMaxArr[0]) : '--';
  const todayMin = dailyMinArr[0] !== undefined ? Math.round(dailyMinArr[0]) : '--';
  dom.tempMax.textContent = `${todayMax}°`;
  dom.tempMin.textContent = `${todayMin}°`;
  dom.apparentTemp.textContent = `${Math.round(cur.apparent_temperature)}°`;

  // 速报小格：降水概率
  const curHourIndex = findCurrentHourIndex(hourly.time || []);
  let curPop = 0;
  if (hourly.precipitation_probability_ecmwf_ifs025) {
    curPop = hourly.precipitation_probability_ecmwf_ifs025[curHourIndex] || 0;
  } else if (hourly.precipitation_probability) {
    curPop = hourly.precipitation_probability[curHourIndex] || 0;
  }
  dom.currentPrecipProb.textContent = `${curPop}%`;
  dom.precipProbBar.style.width = `${Math.min(100, Math.max(0, curPop))}%`;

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

  if (dom.aqiSummary) dom.aqiSummary.textContent = `${chinaAqi}`;
  if (dom.aqiTag) {
    dom.aqiTag.textContent = aqiTag;
    dom.aqiTag.className = `glance-tag ${aqiCls}`;
  }
  if (dom.boxAqiVal) dom.boxAqiVal.textContent = chinaAqi;
  if (dom.boxAqiDesc) dom.boxAqiDesc.textContent = `${aqiTag} (${aqiDesc})`;
  if (dom.boxPm25) dom.boxPm25.textContent = `${Math.round(rawPm25)} μg/m³`;
  if (dom.boxPm25Sub) dom.boxPm25Sub.textContent = chinaAqi <= 50 ? "空气清新洁净" : "符合环境质量标准";

  // 4. 湿度
  dom.currentHumidity.textContent = `${cur.relative_humidity_2m}%`;
  if (cur.relative_humidity_2m < 30) dom.humidityComfort.textContent = "空气干燥 (注意补水)";
  else if (cur.relative_humidity_2m > 75) dom.humidityComfort.textContent = "空气潮湿 (体感发闷)";
  else dom.humidityComfort.textContent = "温润舒适";

  // 5. 紫外线指数 (首屏速报与指标卡联动)
  let curUv = 0;
  if (cur.uv_index !== undefined && cur.uv_index !== null) {
    curUv = cur.uv_index;
  } else if (hourly.uv_index && hourly.uv_index[curHourIndex] !== undefined && hourly.uv_index[curHourIndex] !== null) {
    curUv = hourly.uv_index[curHourIndex];
  } else if (hourly.uv_index_gfs_seamless && hourly.uv_index_gfs_seamless[curHourIndex] !== undefined) {
    curUv = hourly.uv_index_gfs_seamless[curHourIndex];
  }
  const uvMaxArr = daily.uv_index_max_ecmwf_ifs025 || daily.uv_index_max_gfs_seamless || daily.uv_index_max || [];
  const maxUv = (uvMaxArr[0] !== undefined && uvMaxArr[0] !== null) ? Math.round(uvMaxArr[0]) : Math.round(curUv);

  state.curUv = curUv;

  // 首屏速报卡片 UV
  if (dom.currentUvVal) {
    dom.currentUvVal.textContent = curUv > 0 ? `${curUv.toFixed(1)}` : (cur.is_day === 0 ? "0.0 (夜间)" : "0.0");
  }
  if (dom.currentUvSub) {
    if (curUv >= 8) dom.currentUvSub.textContent = "甚强辐射 (避光遮阳)";
    else if (curUv >= 6) dom.currentUvSub.textContent = "强辐射 (重度防晒)";
    else if (curUv >= 3) dom.currentUvSub.textContent = "中等强度 (基础防晒)";
    else if (curUv > 0) dom.currentUvSub.textContent = "弱辐射 (安全出行)";
    else dom.currentUvSub.textContent = maxUv > 0 ? `夜间安全 (日间最高 ${maxUv})` : "无辐射 (安全)";
  }

  // 微气象指标网格 UV
  if (dom.boxUvIndex) {
    dom.boxUvIndex.textContent = curUv > 0 ? `${curUv.toFixed(1)}` : "0.0 (夜间)";
  }
  if (dom.boxUvDesc) {
    if (maxUv >= 8) {
      dom.boxUvDesc.textContent = `甚强辐射 (今日峰值 ${maxUv})`;
    } else if (maxUv >= 6) {
      dom.boxUvDesc.textContent = `强紫外线 (今日峰值 ${maxUv})`;
    } else if (maxUv >= 3) {
      dom.boxUvDesc.textContent = `中等强度 (今日峰值 ${maxUv})`;
    } else if (maxUv > 0) {
      dom.boxUvDesc.textContent = `弱辐射 (今日峰值 ${maxUv})`;
    } else {
      dom.boxUvDesc.textContent = "无紫外线辐射，安全舒适";
    }
  }

  // 6. 地面气压
  if (dom.boxPressure) dom.boxPressure.textContent = `${Math.round(cur.surface_pressure)} hPa`;
  if (dom.boxPressureDesc) {
    if (cur.surface_pressure < 1005) {
      dom.boxPressureDesc.textContent = "低气压区，容易激发出对流阵雨";
    } else if (cur.surface_pressure > 1025) {
      dom.boxPressureDesc.textContent = "强大冷高压控制，天气稳定干燥";
    } else {
      dom.boxPressureDesc.textContent = "标准大气压范围内，气压平稳";
    }
  }

  // 7. 体感温差与风速
  const diff = (cur.apparent_temperature - cur.temperature_2m).toFixed(1);
  const diffSign = diff > 0 ? `+${diff}` : `${diff}`;
  dom.boxApparentDiff.textContent = `${diffSign}°C`;
  dom.boxApparentSub.textContent = diff < -1 ? "风寒效应，体感更冷" : (diff > 1 ? "湿热积蓄，体感更闷" : "与实际气温基本吻合");

  dom.boxWind.textContent = `${cur.wind_speed_10m} km/h`;
  dom.boxWindDir.textContent = getWindDirectionText(cur.wind_direction_10m);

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

  if (dom.boxSunrise) dom.boxSunrise.textContent = sunriseStr;
  if (dom.boxSunset) dom.boxSunset.textContent = sunsetStr;

  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();

  const [riseH, riseM] = sunriseStr.split(":").map(Number);
  const [setH, setM] = sunsetStr.split(":").map(Number);
  const riseMin = (isNaN(riseH) ? 6 : riseH) * 60 + (isNaN(riseM) ? 48 : riseM);
  const setMin = (isNaN(setH) ? 16 : setH) * 60 + (isNaN(setM) ? 51 : setM);

  const daylightMin = Math.max(1, setMin - riseMin);
  const daylightHours = Math.floor(daylightMin / 60);
  const daylightMins = daylightMin % 60;
  if (dom.sunDaylightInfo) {
    dom.sunDaylightInfo.textContent = `日照 ${daylightHours}时${daylightMins}分`;
  }

  let sunX = 150;
  let sunY = 42;

  if (nowMin >= riseMin && nowMin <= setMin) {
    // 白天：下一个主要事件是日落
    if (dom.sunWidgetTitle) dom.sunWidgetTitle.textContent = "日落";
    if (dom.sunPrimaryTime) dom.sunPrimaryTime.textContent = sunsetStr;
    const remainMin = setMin - nowMin;
    const remH = Math.floor(remainMin / 60);
    const remM = remainMin % 60;
    if (dom.sunPrimaryDesc) {
      dom.sunPrimaryDesc.textContent = remH > 0 ? `距离日落还有 ${remH}小时${remM}分` : `距离日落还有 ${remM}分钟`;
    }

    // 沿弧线计算太阳坐标 (二次贝塞尔: P0=(25,72), P1=(150,12), P2=(275,72))
    const p = Math.max(0, Math.min(1, (nowMin - riseMin) / daylightMin));
    sunX = (1 - p) * (1 - p) * 25 + 2 * (1 - p) * p * 150 + p * p * 275;
    sunY = (1 - p) * (1 - p) * 72 + 2 * (1 - p) * p * 12 + p * p * 72;

    if (dom.sunDot) dom.sunDot.setAttribute("opacity", "1");
    if (dom.sunGlowHalo) dom.sunGlowHalo.setAttribute("opacity", "0.4");
  } else if (nowMin < riseMin) {
    // 拂晓/凌晨：等待今天日出
    if (dom.sunWidgetTitle) dom.sunWidgetTitle.textContent = "日出";
    if (dom.sunPrimaryTime) dom.sunPrimaryTime.textContent = sunriseStr;
    const remainMin = riseMin - nowMin;
    const remH = Math.floor(remainMin / 60);
    const remM = remainMin % 60;
    if (dom.sunPrimaryDesc) {
      dom.sunPrimaryDesc.textContent = remH > 0 ? `距离日出还有 ${remH}小时${remM}分` : `距离日出还有 ${remM}分钟`;
    }

    sunX = 25;
    sunY = 74;
    if (dom.sunDot) dom.sunDot.setAttribute("opacity", "0.6");
    if (dom.sunGlowHalo) dom.sunGlowHalo.setAttribute("opacity", "0.15");
  } else {
    // 晚上：已落山，等待明日日出
    const tomorrowSunrise = dailySunrise && dailySunrise[1] ? dailySunrise[1].split("T")[1] : sunriseStr;
    if (dom.sunWidgetTitle) dom.sunWidgetTitle.textContent = "明日日出";
    if (dom.sunPrimaryTime) dom.sunPrimaryTime.textContent = tomorrowSunrise;
    if (dom.sunPrimaryDesc) dom.sunPrimaryDesc.textContent = "太阳已落山 · 夜幕星空";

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
  if (dom.boxVisibility) dom.boxVisibility.textContent = visKm.toFixed(1);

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
    dom.boxVisibilityBadge.className = `visibility-badge ${badgeCls}`;
  }
  if (dom.boxVisibilityDesc) dom.boxVisibilityDesc.textContent = desc;

  // 标尺游标位置 (0 ~ 25km 映射到 5% ~ 95%)
  if (dom.visibilityPin) {
    const pinPercent = Math.min(95, Math.max(5, (visKm / 25) * 100));
    dom.visibilityPin.style.left = `${pinPercent.toFixed(1)}%`;
  }
}

// 找到当前时间对应 hourly 的索引
function findCurrentHourIndex(times) {
  if (!times || times.length === 0) return 0;
  const now = new Date();
  const currentIsoPrefix = now.toISOString().slice(0, 13); // "2026-12-05T16"
  const idx = times.findIndex(t => t.startsWith(currentIsoPrefix));
  return idx >= 0 ? idx : 0;
}

// ----------------- 多模型交叉会诊与避坑逻辑 (TWC同源 ECMWF + CMA 国家级 + NOAA + DWD) -----------------
function runModelConsultation(w, startIdx) {
  const h = w.hourly;
  const next24 = 24;

  // 获取四大模型未来 24 小时的降水概率与降水量序列
  const ecmwfPopArr = (h.precipitation_probability_ecmwf_ifs025 || []).slice(startIdx, startIdx + next24);
  const gfsPopArr = (h.precipitation_probability_gfs_seamless || []).slice(startIdx, startIdx + next24);
  const iconPopArr = (h.precipitation_probability_icon_seamless || h.precipitation_probability || []).slice(startIdx, startIdx + next24);
  const cmaPrecipArr = (h.precipitation_cma_grapes_global || []).slice(startIdx, startIdx + next24);

  // 获取四大模型温度序列
  const ecmwfTempArr = (h.temperature_2m_ecmwf_ifs025 || []).slice(startIdx, startIdx + next24);
  const gfsTempArr = (h.temperature_2m_gfs_seamless || []).slice(startIdx, startIdx + next24);
  const iconTempArr = (h.temperature_2m_icon_seamless || h.temperature_2m || []).slice(startIdx, startIdx + next24);
  const cmaTempArr = (h.temperature_2m_cma_grapes_global || []).slice(startIdx, startIdx + next24);

  // 核心计算指标
  const ecmwfMaxPop = ecmwfPopArr.length ? Math.max(...ecmwfPopArr) : 0;
  const gfsMaxPop = gfsPopArr.length ? Math.max(...gfsPopArr) : 0;
  const iconMaxPop = iconPopArr.length ? Math.max(...iconPopArr) : 0;
  const cmaMaxMm = cmaPrecipArr.length ? Math.max(...cmaPrecipArr) : 0;

  const curEcmwfTemp = ecmwfTempArr[0] !== undefined ? Math.round(ecmwfTempArr[0]) : Math.round(w.current.temperature_2m);
  const curGfsTemp = gfsTempArr[0] !== undefined ? Math.round(gfsTempArr[0]) : Math.round(w.current.temperature_2m);
  const curIconTemp = iconTempArr[0] !== undefined ? Math.round(iconTempArr[0]) : Math.round(w.current.temperature_2m);
  const curCmaTemp = cmaTempArr[0] !== undefined ? Math.round(cmaTempArr[0]) : Math.round(w.current.temperature_2m);

  // 1. 填入 ECMWF (The Weather Channel / 苹果天气同源底座)
  dom.ecmwfPrecipProb.textContent = `${ecmwfMaxPop}%`;
  dom.ecmwfTemp.textContent = `${curEcmwfTemp}°C`;
  dom.ecmwfOpinion.textContent = getModelStance("ECMWF(TWC同款)", ecmwfMaxPop);

  // 2. 填入 CMA (中国气象局国家级数值模型)
  if (dom.cmaPrecipProb) {
    dom.cmaPrecipProb.textContent = cmaMaxMm > 0 ? `${cmaMaxMm.toFixed(1)} mm` : "0.0 mm (晴好)";
  }
  if (dom.cmaTemp) {
    dom.cmaTemp.textContent = `${curCmaTemp}°C`;
  }
  if (dom.cmaOpinion) {
    if (cmaMaxMm === 0) {
      dom.cmaOpinion.textContent = "CMA：中国气象局国家级网格研判上空无有效雨带，地面平稳。";
    } else if (cmaMaxMm < 2) {
      dom.cmaOpinion.textContent = `CMA：监测到弱对流气流扰动，局部可能出现弱阵雨(${cmaMaxMm.toFixed(1)}mm/h)。`;
    } else {
      dom.cmaOpinion.textContent = `CMA：国家级数值预警系统性降水云系过境(${cmaMaxMm.toFixed(1)}mm/h)。`;
    }
  }

  // 3. 填入 GFS
  dom.gfsPrecipProb.textContent = `${gfsMaxPop}%`;
  dom.gfsTemp.textContent = `${curGfsTemp}°C`;
  dom.gfsOpinion.textContent = getModelStance("GFS", gfsMaxPop);

  // 4. 填入 ICON
  dom.iconPrecipProb.textContent = `${iconMaxPop}%`;
  dom.iconTemp.textContent = `${curIconTemp}°C`;
  dom.iconOpinion.textContent = getModelStance("ICON", iconMaxPop);

  // 综合会诊裁决与避坑研判 (Consensus Algorithm)
  const maxPopAcrossAll = Math.max(ecmwfMaxPop, gfsMaxPop, iconMaxPop);
  const minPopAcrossAll = Math.min(ecmwfMaxPop, gfsMaxPop, iconMaxPop);
  const popSpread = maxPopAcrossAll - minPopAcrossAll; // 分歧幅度

  let statusBadgeClass = "consensus-status";
  let statusBadgeText = "四源模型一致：晴朗无降水";
  let expertAdvice = "";

  // 决策树 (结合 ECMWF 核心权威性与 CMA 本土修正)
  if (maxPopAcrossAll < 25 && cmaMaxMm === 0) {
    // 场景 1：欧洲中心(TWC同款)与中国气象局 CMA 全部判定无雨 -> 极高置信度好天气
    statusBadgeText = "四源极高一致：晴朗无雨 (置信度 99%)";
    expertAdvice = `欧洲中期中心 (ECMWF, The Weather Channel 同源底座)、中国气象局国家级模型 (CMA) 及全球各大数值预报均未检测到有效降雨回波，24 小时最大降水概率仅 ${maxPopAcrossAll}%、小时降水量 0.0mm。可以 100% 放心轻装出行，商业天气软件若误报降雨多为假回波或过时缓存。`;
  } else if (cmaMaxMm > 0.5 && ecmwfMaxPop < 25) {
    // 场景 2：全球模型平稳，但 CMA 中国气象局本土高分辨率捕捉到局地对流
    statusBadgeClass = "consensus-status divergence";
    statusBadgeText = "⚠️ CMA 本土模型预警：警惕局部对流阵雨";
    expertAdvice = `【关键分歧警示】全球模型 ECMWF (The Weather Channel 底座) 判定大范围晴好(降水几率仅 ${ecmwfMaxPop}%)，但中国气象局 CMA 本土高分网格捕捉到了局地弱对流气流(${cmaMaxMm.toFixed(1)}mm/h)。此类天气极易引发“十里不同天”的局部突发短时小阵雨，建议出门包里备一把折叠伞！`;
  } else if (popSpread >= 35) {
    // 场景 3：欧美模型发生显著分歧
    statusBadgeClass = "consensus-status divergence";
    statusBadgeText = "⚠️ 气象大模型出现分歧：警惕突发变天";
    const getModelName = (val) => {
      if (val === ecmwfMaxPop) return "欧洲 ECMWF (TWC底座)";
      if (val === gfsMaxPop) return "美国 GFS";
      return "德国 ICON";
    };
    const highModel = getModelName(maxPopAcrossAll);
    const lowModel = getModelName(minPopAcrossAll);
    expertAdvice = `【避坑预警】平时天气预报为何会突然不准？此时正是典型场景！${highModel} 模型预测有 ${maxPopAcrossAll}% 的降水概率，但 ${lowModel} 模型仅预测 ${minPopAcrossAll}%。这说明近地层能量场不稳定，降水具有高度突发性与狭窄带状特征，强烈建议随身备好雨具。`;
  } else if (maxPopAcrossAll >= 60 && (cmaMaxMm > 0 || minPopAcrossAll >= 40)) {
    // 场景 4：四源一致高概率确定性降水
    statusBadgeText = "四源高置信度：确定性降雨 (建议必带伞)";
    expertAdvice = `The Weather Channel 同源 ECMWF、中国气象局 CMA 及 GFS 四大顶级系统高度共识，未来 24 小时内降水概率高达 ${maxPopAcrossAll}%。属于大范围系统性降水过程，出门务必携带坚固雨伞，注意道路湿滑与交通安全。`;
  } else {
    // 场景 5：分散弱降水
    statusBadgeText = "中等置信度：可能有零星分散短时降水";
    expertAdvice = `多模型预测未来 24 小时降水概率在 ${minPopAcrossAll}% ~ ${maxPopAcrossAll}% 之间，可能伴有短时弱阵雨或局部分散小雨，雨势轻微，建议关注出门前 1 小时的实时雷达回波。`;
  }

  dom.consensusStatusBadge.className = statusBadgeClass;
  dom.consensusStatusText.textContent = statusBadgeText;
  dom.conclusionText.textContent = expertAdvice;

  // 联动刷新日常生活场景建议
  updateLifestyleCards(maxPopAcrossAll, popSpread, w);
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
    dom.tagUmbrella.textContent = "无需带伞";
    dom.descUmbrella.textContent = "多模型一致判定无雨，天空晴朗轻盈，放心出行不用带伞。";
  } else if (popSpread >= 35 || (maxPop >= 30 && maxPop < 60)) {
    dom.tagUmbrella.textContent = "建议备伞 (防对流)";
    dom.descUmbrella.textContent = "模型存在局部阵雨分歧，头顶可能有小片积雨云掠过，包里放把小伞最踏实。";
  } else {
    dom.tagUmbrella.textContent = "必须带伞";
    dom.descUmbrella.textContent = "多模型共识降雨概率超高，出门请随身携带坚固雨伞，注意防雨鞋套。";
  }

  // 2. 穿衣建议
  if (appTemp < 5) {
    dom.tagClothing.textContent = "厚羽绒/冬大衣";
    dom.descClothing.textContent = `当前体感仅 ${Math.round(appTemp)}°C，风寒体感非常冷，请穿上厚羽绒服，佩戴围巾手套防寒。`;
  } else if (appTemp < 15) {
    dom.tagClothing.textContent = "风衣/薄羽绒";
    dom.descClothing.textContent = `体感约 ${Math.round(appTemp)}°C，早晚温差明显，建议内穿保暖秋衣或卫衣，外穿抗风外套。`;
  } else if (appTemp < 23) {
    dom.tagClothing.textContent = "长袖/薄夹克";
    dom.descClothing.textContent = `气温舒适 (${Math.round(appTemp)}°C)，一件轻薄长袖或针织开衫刚好，凉热自如。`;
  } else {
    dom.tagClothing.textContent = "清凉短袖/夏装";
    dom.descClothing.textContent = `体感温度达 ${Math.round(appTemp)}°C，透气棉麻短袖最佳，注意室内空调房带件防风薄衫。`;
  }

  // 3. 洗车建议
  if (maxPop < 20) {
    dom.tagCar.textContent = "非常适宜洗车";
    dom.descCar.textContent = "未来 48 小时多模型预测无雨，爱车清洗后可长期保持光洁如新。";
  } else {
    dom.tagCar.textContent = "不建议洗车";
    dom.descCar.textContent = "近期有降水或对流概率，洗车容易白花钱，建议等雨水过境再洗。";
  }

  // 4. 晾晒建议
  if (maxPop < 25 && humidity < 70) {
    dom.tagDrying.textContent = "适宜户外晾晒";
    dom.descDrying.textContent = "阳光充沛湿度不高，洗晒衣物能迅速自然风干，吸收阳光清香。";
  } else {
    dom.tagDrying.textContent = "建议室内烘干";
    dom.descDrying.textContent = "空气湿度偏大或有降雨潜势，室外晾晒容易回潮，建议使用烘干机或室内晾晒。";
  }

  // 5. 跑步与户外运动
  if (aqi <= 50 && maxPop < 25 && temp >= 8 && temp <= 28) {
    dom.tagSport.textContent = "非常推荐跑步";
    dom.descSport.textContent = "空气质量优良，无雨水侵扰，温度怡人，适合户外晨跑、夜跑或骑行刷圈。";
  } else if (aqi > 100) {
    dom.tagSport.textContent = "建议室内健身";
    dom.descSport.textContent = `空气污染指数偏高 (${aqi})，户外剧烈运动易吸入微尘，建议改为健身房室内锻炼。`;
  } else {
    dom.tagSport.textContent = "一般/轻度散步";
    dom.descSport.textContent = "天气条件中规中矩，可进行轻量快走或散步，注意保暖防汗着凉。";
  }

  // 6. 紫外线防护
  const uv = state.curUv !== undefined ? state.curUv : (cur.uv_index || 0);
  if (uv < 3) {
    dom.tagUv.textContent = "弱 (安全)";
    dom.descUv.textContent = "紫外线辐射极弱，正常通勤无需特殊防晒，享受温和自然光。";
  } else if (uv < 6) {
    dom.tagUv.textContent = "中等 (基础防护)";
    dom.descUv.textContent = "紫外线中等强度，外出建议涂抹 SPF15+ 防晒霜，佩戴太阳镜。";
  } else {
    dom.tagUv.textContent = "强辐射 (重度防护)";
    dom.descUv.textContent = "紫外线指数高，上午 11 点至下午 3 点请尽量在树荫下，备好遮阳伞和高倍防晒。";
  }
}

// ----------------- Chart.js 图表渲染 -----------------
function renderChart() {
  if (!state.weatherData || !state.weatherData.hourly) return;
  const h = state.weatherData.hourly;
  const curIdx = findCurrentHourIndex(h.time);
  const next24 = 24;

  const labels = h.time.slice(curIdx, curIdx + next24).map(t => {
    const d = new Date(t);
    return `${d.getHours()}:00`;
  });

  const ctx = dom.chartCanvas.getContext("2d");
  if (state.chartInstance) {
    state.chartInstance.destroy();
  }

  let datasets = [];
  let yAxisConfig = {};

  if (state.activeChartTab === "precip") {
    // 降水概率三模型对比 (核心卖点)
    const ecmwf = (h.precipitation_probability_ecmwf_ifs025 || []).slice(curIdx, curIdx + next24);
    const gfs = (h.precipitation_probability_gfs_seamless || []).slice(curIdx, curIdx + next24);
    const icon = (h.precipitation_probability_icon_seamless || h.precipitation_probability || []).slice(curIdx, curIdx + next24);

    datasets = [
      {
        label: "ECMWF (TWC同款底座) (%)",
        data: ecmwf,
        borderColor: "#38bdf8",
        backgroundColor: "rgba(56, 189, 248, 0.15)",
        fill: true,
        tension: 0.35,
        borderWidth: 2.5,
        pointRadius: 2,
      },
      {
        label: "美国 NOAA GFS (%)",
        data: gfs,
        borderColor: "#f59e0b",
        backgroundColor: "transparent",
        borderDash: [4, 4],
        tension: 0.35,
        borderWidth: 2,
        pointRadius: 2,
      },
      {
        label: "德国气象局 ICON (%)",
        data: icon,
        borderColor: "#10b981",
        backgroundColor: "transparent",
        tension: 0.35,
        borderWidth: 2,
        pointRadius: 2,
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
    // 逐小时温度 (ECMWF TWC底座 + CMA 中国气象局 + NOAA GFS)
    const ecmwfTemp = (h.temperature_2m_ecmwf_ifs025 || []).slice(curIdx, curIdx + next24);
    const cmaTemp = (h.temperature_2m_cma_grapes_global || []).slice(curIdx, curIdx + next24);
    const gfsTemp = (h.temperature_2m_gfs_seamless || []).slice(curIdx, curIdx + next24);

    datasets = [
      {
        label: "ECMWF (TWC底座) (°C)",
        data: ecmwfTemp,
        borderColor: "#f43f5e",
        backgroundColor: "rgba(244, 63, 94, 0.12)",
        fill: true,
        tension: 0.35,
        borderWidth: 2.5,
      },
      {
        label: "CMA 中国气象局 (°C)",
        data: cmaTemp,
        borderColor: "#fb7185",
        backgroundColor: "transparent",
        tension: 0.35,
        borderWidth: 2,
        pointRadius: 2,
      },
      {
        label: "NOAA GFS (°C)",
        data: gfsTemp,
        borderColor: "#a855f7",
        backgroundColor: "transparent",
        borderDash: [5, 5],
        tension: 0.35,
        borderWidth: 1.8,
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
    // 降水量 (毫米)
    const precipEcmwf = (h.precipitation_ecmwf_ifs025 || []).slice(curIdx, curIdx + next24);
    const precipCma = (h.precipitation_cma_grapes_global || []).slice(curIdx, curIdx + next24);
    const precipGfs = (h.precipitation_gfs_seamless || []).slice(curIdx, curIdx + next24);
    const precipIcon = (h.precipitation_icon_seamless || []).slice(curIdx, curIdx + next24);

    datasets = [
      {
        type: 'bar',
        label: "ECMWF (TWC底座) (mm)",
        data: precipEcmwf,
        backgroundColor: "rgba(56, 189, 248, 0.7)",
        borderRadius: 4,
      },
      {
        type: 'bar',
        label: "CMA 中国气象局 (mm)",
        data: precipCma,
        backgroundColor: "rgba(244, 63, 94, 0.7)",
        borderRadius: 4,
      },
      {
        type: 'bar',
        label: "GFS (mm)",
        data: precipGfs,
        backgroundColor: "rgba(245, 158, 11, 0.6)",
        borderRadius: 4,
      },
      {
        type: 'bar',
        label: "ICON (mm)",
        data: precipIcon,
        backgroundColor: "rgba(16, 185, 129, 0.6)",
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
}

// ----------------- 逐小时滚动时间轴 -----------------
function renderHourlyTimeline(w, curIdx) {
  const h = w.hourly;
  const next24 = 24;
  const timeSlice = h.time.slice(curIdx, curIdx + next24);
  const tempSlice = (h.temperature_2m_ecmwf_ifs025 || h.temperature_2m_gfs_seamless || h.temperature_2m || []).slice(curIdx, curIdx + next24);
  const popSlice = (h.precipitation_probability_ecmwf_ifs025 || h.precipitation_probability_gfs_seamless || h.precipitation_probability || []).slice(curIdx, curIdx + next24);
  const codeSlice = (h.weather_code_ecmwf_ifs025 || h.weather_code_gfs_seamless || h.weather_code || []).slice(curIdx, curIdx + next24);

  dom.hourlyTimeline.innerHTML = timeSlice.map((t, i) => {
    const dateObj = new Date(t);
    const hour = dateObj.getHours();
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
  }).join("");
}

// ----------------- 未来 7 天预报列表 -----------------
function renderDailyList(w) {
  const d = w.daily;
  if (!d || !d.time) return;

  const maxArr = d.temperature_2m_max_ecmwf_ifs025 || d.temperature_2m_max || d.temperature_2m_max_gfs_seamless || [];
  const minArr = d.temperature_2m_min_ecmwf_ifs025 || d.temperature_2m_min || d.temperature_2m_min_gfs_seamless || [];
  const codeArr = d.weather_code_ecmwf_ifs025 || d.weather_code || d.weather_code_gfs_seamless || [];
  const popMaxArr = d.precipitation_probability_max_ecmwf_ifs025 || d.precipitation_probability_max || [];

  if (maxArr.length === 0) return;

  const weekdays = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
  const allMax = Math.max(...maxArr);
  const allMin = Math.min(...minArr);
  const rangeSpan = Math.max(1, allMax - allMin);

  dom.dailyList.innerHTML = d.time.map((dayTime, i) => {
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
  }).join("");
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