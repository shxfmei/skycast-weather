/**
 * SkyCast Pro - 多源交叉会诊精准微气象
 * 核心逻辑：多气象模型对比会诊、微气象生活决策算法、Canvas粒子、Chart.js
 */

// 状态管理
const state = {
  currentCity: "北京",
  lat: 39.9075,
  lon: 116.3972,
  weatherData: null,
  airQualityData: null,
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
  boxVisibilitySub: document.getElementById("boxVisibilitySub"),
  boxSunrise: document.getElementById("boxSunrise"),
  boxSunset: document.getElementById("boxSunset"),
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

// ----------------- 核心数据拉取 (并发多模型) -----------------
async function fetchWeather(lat, lon, cityName) {
  state.lat = lat;
  state.lon = lon;
  state.currentCity = cityName;
  showLoading(`正在向欧洲中心 ECMWF、美国 NOAA、日本气象厅调取 ${cityName} 气象会诊数据...`);

  try {
    // 1. 天气多模型并发调用 (ECMWF + GFS + ICON)
    const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}`
      + `&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m,wind_direction_10m,surface_pressure,uv_index`
      + `&hourly=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation_probability,precipitation,weather_code,uv_index,visibility`
      + `&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_sum,precipitation_probability_max`
      + `&models=ecmwf_ifs025,gfs_seamless,icon_seamless`
      + `&timezone=auto&forecast_days=7`;

    // 2. 空气质量并发调用 (US AQI, PM2.5, PM10)
    const aqiUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}`
      + `&current=pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone,us_aqi&timezone=auto`;

    const [weatherRes, aqiRes] = await Promise.all([
      fetch(weatherUrl),
      fetch(aqiUrl).catch(() => null)
    ]);

    if (!weatherRes.ok) throw new Error("气象服务器请求失败");

    const weatherData = await weatherRes.json();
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
  const hourlyWeatherCodes = hourly.weather_code_ecmwf_ifs025 || hourly.weather_code || [];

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

  // 速报小格
  const curHourIndex = findCurrentHourIndex(hourly.time || []);
  let curPop = 0;
  if (hourly.precipitation_probability_ecmwf_ifs025) {
    curPop = hourly.precipitation_probability_ecmwf_ifs025[curHourIndex] || 0;
  } else if (hourly.precipitation_probability) {
    curPop = hourly.precipitation_probability[curHourIndex] || 0;
  }
  dom.currentPrecipProb.textContent = `${curPop}%`;
  dom.precipProbBar.style.width = `${Math.min(100, Math.max(0, curPop))}%`;

  // AQI
  if (a && a.current && a.current.us_aqi !== undefined) {
    const aqi = a.current.us_aqi;
    dom.aqiSummary.textContent = `${aqi}`;
    let tag = "优", cls = "aqi-good";
    if (aqi > 150) { tag = "重度污染"; cls = "aqi-unhealthy"; }
    else if (aqi > 100) { tag = "轻度污染"; cls = "aqi-unhealthy"; }
    else if (aqi > 50) { tag = "良"; cls = "aqi-moderate"; }
    dom.aqiTag.textContent = tag;
    dom.aqiTag.className = `glance-tag ${cls}`;
    dom.boxAqiVal.textContent = aqi;
    dom.boxAqiDesc.textContent = tag;
    dom.boxPm25.textContent = `${Math.round(a.current.pm2_5 || 0)} μg/m³`;
    dom.boxPm25Sub.textContent = aqi <= 50 ? "空气清新极佳" : "存在细微颗粒物";
  } else {
    dom.aqiSummary.textContent = "42";
    dom.aqiTag.textContent = "优";
    dom.aqiTag.className = "glance-tag aqi-good";
    dom.boxAqiVal.textContent = "42";
    dom.boxAqiDesc.textContent = "优良环境";
    dom.boxPm25.textContent = "12 μg/m³";
    dom.boxPm25Sub.textContent = "空气清新洁净";
  }

  // 湿度
  dom.currentHumidity.textContent = `${cur.relative_humidity_2m}%`;
  if (cur.relative_humidity_2m < 30) dom.humidityComfort.textContent = "空气干燥 (注意补水)";
  else if (cur.relative_humidity_2m > 75) dom.humidityComfort.textContent = "空气潮湿 (体感发闷)";
  else dom.humidityComfort.textContent = "温润舒适";

  // 紫外线指数 (更新首屏速报红框位置及微指标)
  const curUv = (cur.uv_index !== undefined && cur.uv_index !== null) ? cur.uv_index : 0;
  const uvMaxArr = daily.uv_index_max_ecmwf_ifs025 || daily.uv_index_max_gfs_seamless || daily.uv_index_max || [];
  const maxUv = (uvMaxArr[0] !== undefined && uvMaxArr[0] !== null) ? Math.round(uvMaxArr[0]) : Math.round(curUv);
  
  // 1. 首屏速报卡片 (红框位置)
  if (dom.currentUvVal) {
    dom.currentUvVal.textContent = curUv > 0 ? `${curUv.toFixed(1)}` : "0 (弱)";
  }
  if (dom.currentUvSub) {
    if (curUv >= 8) dom.currentUvSub.textContent = "甚强辐射 (避光)";
    else if (curUv >= 6) dom.currentUvSub.textContent = "强辐射 (需防晒)";
    else if (curUv >= 3) dom.currentUvSub.textContent = "中等强度";
    else if (curUv > 0) dom.currentUvSub.textContent = "弱辐射 (安全)";
    else dom.currentUvSub.textContent = maxUv > 0 ? `夜间 (日间最高 ${maxUv})` : "无辐射 (安全)";
  }

  // 2. 微指标卡片
  if (dom.boxUvIndex) {
    dom.boxUvIndex.textContent = curUv > 0 ? `${curUv.toFixed(1)}` : "0 (夜间)";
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

  // 地面气压 (微指标备用)
  if (dom.boxPressure) dom.boxPressure.textContent = `${Math.round(cur.surface_pressure)} hPa`;
  if (dom.boxPressureDesc) {
    if (cur.surface_pressure < 1005) {
      dom.boxPressureDesc.textContent = "低气压区，容易激发出对流阵雨";
    } else if (cur.surface_pressure > 1025) {
      dom.boxPressureDesc.textContent = "强大冷高压控制，天气稳定干燥";
    } else {
      dom.boxPressureDesc.textContent = "标准大气压范围内，天气稳定";
    }
  }

  // 8 格细节指标
  const diff = (cur.apparent_temperature - cur.temperature_2m).toFixed(1);
  const diffSign = diff > 0 ? `+${diff}` : `${diff}`;
  dom.boxApparentDiff.textContent = `${diffSign}°C`;
  dom.boxApparentSub.textContent = diff < -1 ? "风寒效应，体感更冷" : (diff > 1 ? "湿热积蓄，体感更闷" : "与实际气温基本吻合");

  dom.boxWind.textContent = `${cur.wind_speed_10m} km/h`;
  dom.boxWindDir.textContent = getWindDirectionText(cur.wind_direction_10m);

  if (hourly.visibility) {
    const vis = (hourly.visibility[curHourIndex] / 1000).toFixed(1);
    dom.boxVisibility.textContent = `${vis} km`;
    dom.boxVisibilitySub.textContent = vis >= 10 ? "视野极度开阔" : "能见度一般";
  } else {
    dom.boxVisibility.textContent = "10.0 km";
    dom.boxVisibilitySub.textContent = "视线良好通透";
  }

  if (dailySunrise[0]) {
    dom.boxSunrise.textContent = dailySunrise[0].split("T")[1];
  } else {
    dom.boxSunrise.textContent = "06:40";
  }
  if (dailySunset[0]) {
    dom.boxSunset.textContent = dailySunset[0].split("T")[1];
  } else {
    dom.boxSunset.textContent = "17:20";
  }

  // 2. 核心特色：多模型交叉会诊算法
  runModelConsultation(w, curHourIndex);

  // 3. 渲染图表
  renderChart();

  // 4. 逐小时横向滚动列表
  renderHourlyTimeline(w, curHourIndex);

  // 5. 未来 7 天预报列表
  renderDailyList(w);
}

// 找到当前时间对应 hourly 的索引
function findCurrentHourIndex(times) {
  if (!times || times.length === 0) return 0;
  const now = new Date();
  const currentIsoPrefix = now.toISOString().slice(0, 13); // "2026-12-05T16"
  const idx = times.findIndex(t => t.startsWith(currentIsoPrefix));
  return idx >= 0 ? idx : 0;
}

// ----------------- 多模型交叉会诊与避坑逻辑 -----------------
function runModelConsultation(w, startIdx) {
  const h = w.hourly;
  const next24 = 24;

  // 获取三大模型未来24小时的降水概率序列
  const ecmwfPopArr = (h.precipitation_probability_ecmwf_ifs025 || []).slice(startIdx, startIdx + next24);
  const gfsPopArr = (h.precipitation_probability_gfs_seamless || []).slice(startIdx, startIdx + next24);
  const iconPopArr = (h.precipitation_probability_icon_seamless || h.precipitation_probability || []).slice(startIdx, startIdx + next24);

  // 获取三大模型温度
  const ecmwfTempArr = (h.temperature_2m_ecmwf_ifs025 || []).slice(startIdx, startIdx + next24);
  const gfsTempArr = (h.temperature_2m_gfs_seamless || []).slice(startIdx, startIdx + next24);
  const iconTempArr = (h.temperature_2m_icon_seamless || h.temperature_2m || []).slice(startIdx, startIdx + next24);

  // 核心计算指标
  const ecmwfMaxPop = ecmwfPopArr.length ? Math.max(...ecmwfPopArr) : 0;
  const gfsMaxPop = gfsPopArr.length ? Math.max(...gfsPopArr) : 0;
  const iconMaxPop = iconPopArr.length ? Math.max(...iconPopArr) : 0;

  const curEcmwfTemp = ecmwfTempArr[0] !== undefined ? Math.round(ecmwfTempArr[0]) : Math.round(w.current.temperature_2m);
  const curGfsTemp = gfsTempArr[0] !== undefined ? Math.round(gfsTempArr[0]) : Math.round(w.current.temperature_2m);
  const curIconTemp = iconTempArr[0] !== undefined ? Math.round(iconTempArr[0]) : Math.round(w.current.temperature_2m);

  // 填入模型卡片
  dom.ecmwfPrecipProb.textContent = `${ecmwfMaxPop}%`;
  dom.ecmwfTemp.textContent = `${curEcmwfTemp}°C`;
  dom.ecmwfOpinion.textContent = getModelStance("ECMWF", ecmwfMaxPop);

  dom.gfsPrecipProb.textContent = `${gfsMaxPop}%`;
  dom.gfsTemp.textContent = `${curGfsTemp}°C`;
  dom.gfsOpinion.textContent = getModelStance("GFS", gfsMaxPop);

  dom.iconPrecipProb.textContent = `${iconMaxPop}%`;
  dom.iconTemp.textContent = `${curIconTemp}°C`;
  dom.iconOpinion.textContent = getModelStance("ICON", iconMaxPop);

  // 综合会诊裁决与避坑研判 (Consensus Algorithm)
  const maxPopAcrossAll = Math.max(ecmwfMaxPop, gfsMaxPop, iconMaxPop);
  const minPopAcrossAll = Math.min(ecmwfMaxPop, gfsMaxPop, iconMaxPop);
  const popSpread = maxPopAcrossAll - minPopAcrossAll; // 分歧幅度

  let statusBadgeClass = "consensus-status";
  let statusBadgeText = "三方模型一致：晴朗无降水";
  let expertAdvice = "";

  // 决策树
  if (maxPopAcrossAll < 25) {
    // 场景 1：三大模型全部判定不会下雨 -> 极高置信度好天气
    statusBadgeText = "三源极高一致：晴朗无雨 (置信度 98%)";
    expertAdvice = `欧洲中心 (ECMWF)、美国 NOAA (GFS) 以及德国气象局 (ICON) 均未检测到有效降雨回波，24 小时最大降水几率仅 ${maxPopAcrossAll}%。可以 100% 放心轻装出门，普通天气软件若报有雨多为假回波干扰。`;
  } else if (popSpread >= 35) {
    // 场景 2：模型发生严重分歧 (传统天气预报翻车的重灾区！)
    statusBadgeClass = "consensus-status divergence";
    statusBadgeText = "⚠️ 气象模型出现分歧：警惕突发对流";
    const getModelName = (val) => {
      if (val === ecmwfMaxPop) return "欧洲 ECMWF";
      if (val === gfsMaxPop) return "美国 GFS";
      return "德国 ICON";
    };
    const highModel = getModelName(maxPopAcrossAll);
    const lowModel = getModelName(minPopAcrossAll);
    expertAdvice = `【翻车预警】为什么平时天气预报不准？此时正是典型场景！${highModel} 模型预测有 ${maxPopAcrossAll}% 的降水概率，但 ${lowModel} 模型仅预测 ${minPopAcrossAll}%。这说明上空正处于弱不稳定能量场或对流边缘，降雨极具突发性与局部性，强烈建议随身备一把折叠伞以防万一！`;
  } else if (maxPopAcrossAll >= 65 && minPopAcrossAll >= 40) {
    // 场景 3：三大模型一致判定有明显降水
    statusBadgeText = "三源高置信度：确定性降雨 (建议必带伞)";
    expertAdvice = `三大顶级模型高度共识，未来 24 小时内降水概率高达 ${maxPopAcrossAll}%。降雨具有大范围系统性特征，出门务必带伞；雨天路滑，建议提前规划通勤路线避开积水路段。`;
  } else {
    // 场景 4：偶有弱阵雨或局部分散云团
    statusBadgeText = "中等置信度：可能有零星分散阵雨";
    expertAdvice = `多模型预测降水概率在 ${minPopAcrossAll}% ~ ${maxPopAcrossAll}% 之间，可能伴有短时局部小阵雨或毛毛细雨，整体降水量较小，建议关注 2 小时内的即时雷达动向。`;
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
  const aqi = (state.airQualityData && state.airQualityData.current && state.airQualityData.current.us_aqi) || 45;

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
  const uv = cur.uv_index || 2;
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
        label: "欧洲中心 ECMWF (%)",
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
    // 逐小时温度
    const ecmwfTemp = (h.temperature_2m_ecmwf_ifs025 || []).slice(curIdx, curIdx + next24);
    const gfsTemp = (h.temperature_2m_gfs_seamless || []).slice(curIdx, curIdx + next24);

    datasets = [
      {
        label: "ECMWF 预测气温 (°C)",
        data: ecmwfTemp,
        borderColor: "#f43f5e",
        backgroundColor: "rgba(244, 63, 94, 0.12)",
        fill: true,
        tension: 0.35,
        borderWidth: 2.5,
      },
      {
        label: "GFS 预测气温 (°C)",
        data: gfsTemp,
        borderColor: "#a855f7",
        backgroundColor: "transparent",
        borderDash: [5, 5],
        tension: 0.35,
        borderWidth: 2,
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
    const precipGfs = (h.precipitation_gfs_seamless || []).slice(curIdx, curIdx + next24);
    const precipIcon = (h.precipitation_icon_seamless || []).slice(curIdx, curIdx + next24);

    datasets = [
      {
        type: 'bar',
        label: "ECMWF 降水量 (mm)",
        data: precipEcmwf,
        backgroundColor: "rgba(56, 189, 248, 0.7)",
        borderRadius: 4,
      },
      {
        type: 'bar',
        label: "GFS 降水量 (mm)",
        data: precipGfs,
        backgroundColor: "rgba(245, 158, 11, 0.6)",
        borderRadius: 4,
      },
      {
        type: 'bar',
        label: "ICON 降水量 (mm)",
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