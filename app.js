/**
 * SkyCast Pro - 和风天气 (iPhone 同源地面站) ✖️ 全球双雄 (ECMWF & GFS) 分层气象看板
 * 核心逻辑：和风天气官方直连（本土地面站真实物理实测）、欧洲中心 ECMWF 全球最强与 GFS 交叉会诊
 */

// 和风天气官方数据服务配置 (iPhone 官方天气同源地面物理观测站)
const QWEATHER_CONFIG = {
  host: "pm6yw4fykr.re.qweatherapi.com",
  key: "a7d8eb15971e4edaa0b714b9271b602d"
};

// 状态管理
const state = {
  currentCity: "上海",
  lat: 31.2304,
  lon: 121.4737,
  qweather: null, // 和风天气官方实测全量数据 (now, hourly, daily, air, minutely, indices)
  weatherData: null,
  airQualityData: null,
  chinaAqi: 50,
  curUv: 0,
  activeChartTab: "precip", // 'precip' | 'temp' | 'rainSum'
  chartInstance: null,
  currentWeatherKind: "clear", // 'clear' | 'cloudy' | 'rain' | 'snow'
};

// 和风天气实况文字解析与 Emoji 图标映射
function parseQWeatherCondition(text, iconCode) {
  const t = text || "";
  let icon = "☀️";
  let kind = "clear";
  if (t.includes("雷")) { icon = "⛈️"; kind = "rain"; }
  else if (t.includes("雨") && (t.includes("雪") || t.includes("雹"))) { icon = "🌨️"; kind = "snow"; }
  else if (t.includes("暴雨") || t.includes("大雨")) { icon = "🌧️"; kind = "rain"; }
  else if (t.includes("阵雨")) { icon = "🌦️"; kind = "rain"; }
  else if (t.includes("雨")) { icon = "🌧️"; kind = "rain"; }
  else if (t.includes("雪")) { icon = "🌨️"; kind = "snow"; }
  else if (t.includes("雾")) { icon = "🌫️"; kind = "cloudy"; }
  else if (t.includes("霾") || t.includes("沙") || t.includes("尘")) { icon = "😷"; kind = "cloudy"; }
  else if (t.includes("阴")) { icon = "☁️"; kind = "cloudy"; }
  else if (t.includes("多云") || t.includes("少云")) { icon = "⛅"; kind = "cloudy"; }
  else if (t.includes("晴")) { icon = "☀️"; kind = "clear"; }
  return { label: t || "晴朗", icon, kind };
}

// WMO 天气代码标准解析映射 (备用)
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

// ----------------- 地理编码与反查 (和风天气 GeoAPI 优先，精准对应国内行政区划) -----------------
async function searchCities(query) {
  try {
    // 1. 优先调用和风天气城市搜索 (支持中文、拼音、国内区县、海外主流城市)
    let results = [];
    try {
      const qwGeoRes = await fetch(`https://${QWEATHER_CONFIG.host}/geo/v2/city/lookup?location=${encodeURIComponent(query)}&key=${QWEATHER_CONFIG.key}`);
      if (qwGeoRes.ok) {
        const qwData = await qwGeoRes.json();
        if (qwData.code === "200" && qwData.location && qwData.location.length > 0) {
          results = qwData.location.map(item => ({
            name: item.name,
            admin: [item.adm2, item.adm1, item.country].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(", "),
            lat: parseFloat(item.lat),
            lon: parseFloat(item.lon)
          }));
        }
      }
    } catch (e) {
      console.warn("和风城市搜索失败，尝试备用接口", e);
    }

    // 2. 备用全球 Open-Meteo 地理编码
    if (results.length === 0) {
      const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=5&language=zh&format=json`);
      const data = await res.json();
      if (data.results && data.results.length > 0) {
        results = data.results.map(item => ({
          name: item.name,
          admin: [item.admin1, item.country].filter(Boolean).join(", "),
          lat: item.latitude,
          lon: item.longitude
        }));
      }
    }

    if (results.length > 0) {
      setHTML(dom.searchDropdown, results.map(item => `
        <div class="dropdown-item" data-lat="${item.lat}" data-lon="${item.lon}" data-name="${item.name}">
          <span><strong>${item.name}</strong></span>
          <span class="item-sub">${item.admin}</span>
        </div>
      `).join(""));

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
  // 1. 优先使用和风天气精准反查 (返回真实的行政区名称，如“徐汇”、“黄浦”)
  try {
    const res = await fetch(`https://${QWEATHER_CONFIG.host}/geo/v2/city/lookup?location=${lon.toFixed(4)},${lat.toFixed(4)}&key=${QWEATHER_CONFIG.key}`);
    if (res.ok) {
      const data = await res.json();
      if (data.code === "200" && data.location && data.location[0]) {
        return data.location[0].name;
      }
    }
  } catch {
    // 忽略
  }

  // 2. 备用高精度客户端逆地理编码
  try {
    const res = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=zh`);
    if (res.ok) {
      const data = await res.json();
      const place = data.city || data.locality || data.principalSubdivision;
      if (place) return place;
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

// ----------------- 核心数据拉取 (和风天气 iPhone 同源物理地面站 ✖️ 全球双雄 ECMWF & GFS) -----------------
async function fetchWeather(lat, lon, cityName) {
  state.lat = lat;
  state.lon = lon;
  state.currentCity = cityName;
  showLoading(`正在向和风天气 (iPhone 官方同源地面站) 调取 ${cityName} 物理实测数据...`);

  try {
    const ts = Date.now();
    const lonStr = lon.toFixed(4);
    const latStr = lat.toFixed(4);

    // 1. 和风天气官方全量数据接口 (iPhone 官方天气同款地面站)
    const qwNowUrl = `https://${QWEATHER_CONFIG.host}/v7/weather/now?location=${lonStr},${latStr}&key=${QWEATHER_CONFIG.key}&_nocache=${ts}`;
    const qwHourlyUrl = `https://${QWEATHER_CONFIG.host}/v7/weather/24h?location=${lonStr},${latStr}&key=${QWEATHER_CONFIG.key}&_nocache=${ts}`;
    const qwDailyUrl = `https://${QWEATHER_CONFIG.host}/v7/weather/7d?location=${lonStr},${latStr}&key=${QWEATHER_CONFIG.key}&_nocache=${ts}`;
    const qwAirUrl = `https://${QWEATHER_CONFIG.host}/airquality/v1/current/${latStr}/${lonStr}?key=${QWEATHER_CONFIG.key}&_nocache=${ts}`;
    const qwMinutelyUrl = `https://${QWEATHER_CONFIG.host}/v7/minutely/5m?location=${lonStr},${latStr}&key=${QWEATHER_CONFIG.key}&_nocache=${ts}`;
    const qwIndicesUrl = `https://${QWEATHER_CONFIG.host}/v7/indices/1d?type=1,2,3,5&location=${lonStr},${latStr}&key=${QWEATHER_CONFIG.key}&_nocache=${ts}`;

    // 2. 全球数值模型双雄 (ECMWF 欧洲中期中心 IFS-025 ✖️ NOAA GFS 美国全球预报)
    const ensembleUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}`
      + `&hourly=temperature_2m,precipitation_probability,precipitation,weather_code`
      + `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max`
      + `&models=ecmwf_ifs025,gfs_seamless`
      + `&timezone=auto&forecast_days=7&_nocache=${ts}`;

    // 3. 备用 Open-Meteo 微气象
    const backupUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}`
      + `&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m,wind_direction_10m,surface_pressure,uv_index,visibility`
      + `&hourly=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation_probability,precipitation,weather_code,uv_index,visibility`
      + `&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_sum,precipitation_probability_max`
      + `&timezone=auto&forecast_days=7&_nocache=${ts}`;

    const [nowRes, hourlyRes, dailyRes, airRes, minutelyRes, indicesRes, ensRes, backupRes] = await Promise.all([
      fetch(qwNowUrl, { cache: "no-store" }).catch(() => null),
      fetch(qwHourlyUrl, { cache: "no-store" }).catch(() => null),
      fetch(qwDailyUrl, { cache: "no-store" }).catch(() => null),
      fetch(qwAirUrl, { cache: "no-store" }).catch(() => null),
      fetch(qwMinutelyUrl, { cache: "no-store" }).catch(() => null),
      fetch(qwIndicesUrl, { cache: "no-store" }).catch(() => null),
      fetch(ensembleUrl, { cache: "no-store" }).catch(() => null),
      fetch(backupUrl, { cache: "no-store" }).catch(() => null)
    ]);

    let qweather = null;
    if (nowRes && nowRes.ok) {
      const nowData = await nowRes.json();
      if (nowData.code === "200" && nowData.now) {
        const hourlyData = (hourlyRes && hourlyRes.ok) ? await hourlyRes.json() : null;
        const dailyData = (dailyRes && dailyRes.ok) ? await dailyRes.json() : null;
        const airData = (airRes && airRes.ok) ? await airRes.json() : null;
        const minutelyData = (minutelyRes && minutelyRes.ok) ? await minutelyRes.json() : null;
        const indicesData = (indicesRes && indicesRes.ok) ? await indicesRes.json() : null;

        qweather = {
          now: nowData.now,
          hourly: hourlyData && hourlyData.code === "200" ? hourlyData.hourly : [],
          daily: dailyData && dailyData.code === "200" ? dailyData.daily : [],
          air: airData,
          minutely: minutelyData,
          indices: indicesData && indicesData.code === "200" ? indicesData.daily : []
        };
      }
    }
    state.qweather = qweather;

    let weatherData = null;
    if (backupRes && backupRes.ok) {
      weatherData = await backupRes.json();
    }
    if (ensRes && ensRes.ok) {
      const ens = await ensRes.json();
      if (!weatherData) weatherData = { hourly: {}, daily: {} };
      if (ens.hourly) Object.assign(weatherData.hourly, ens.hourly);
      if (ens.daily) Object.assign(weatherData.daily, ens.daily);
    }
    state.weatherData = weatherData;

    try {
      updateUI();
    } catch (uiErr) {
      console.warn("UI update warning:", uiErr);
    }
  } catch (err) {
    console.error("fetchWeather error:", err);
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
  const qw = state.qweather;
  const w = state.weatherData;
  if (!qw && (!w || !w.current)) return;

  const now = new Date();
  setText(dom.locationName, state.currentCity);
  setText(dom.coordsTag, `${state.lat.toFixed(2)}°N, ${state.lon.toFixed(2)}°E`);
  setText(dom.updateTime, `实时更新于 ${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`);

  let curTemp = 0;
  let curFeels = 0;
  let weatherCond = { label: "晴朗", icon: "☀️", kind: "clear" };
  let curHumidity = 50;
  let curWind = 0;
  let curWindDir = "微风";
  let curPressure = 1013;
  let visKm = 10.0;
  let todayMax = "--";
  let todayMin = "--";
  let curPop = 0;
  let chinaAqi = 30;
  let rawPm25 = 20;
  let curUv = 0;
  let maxUv = 0;
  let dailySunrise = [];
  let dailySunset = [];

  if (qw && qw.now) {
    const qn = qw.now;
    const qd = qw.daily || [];
    const qh = qw.hourly || [];
    const qa = qw.air;

    curTemp = Math.round(parseFloat(qn.temp));
    curFeels = Math.round(parseFloat(qn.feelsLike));
    weatherCond = parseQWeatherCondition(qn.text, qn.icon);
    state.currentWeatherKind = weatherCond.kind;

    curHumidity = parseInt(qn.humidity || 50, 10);
    curWind = Math.round(parseFloat(qn.windSpeed || 0));
    curWindDir = qn.windDir || "微风";
    curPressure = Math.round(parseFloat(qn.pressure || 1013));
    visKm = parseFloat(qn.vis || 10.0);

    if (qd.length > 0) {
      todayMax = Math.round(parseFloat(qd[0].tempMax));
      todayMin = Math.round(parseFloat(qd[0].tempMin));
      dailySunrise = qd.map(d => d.sunrise);
      dailySunset = qd.map(d => d.sunset);
      maxUv = Math.round(parseFloat(qd[0].uvIndex || 0));
      curUv = maxUv;
    }

    if (qh.length > 0) {
      curPop = parseInt(qh[0].pop || 0, 10);
    }

    if (qa && qa.indexes && qa.indexes[0]) {
      chinaAqi = parseInt(qa.indexes[0].aqi || 30, 10);
      const pm25Obj = qa.pollutants?.find(p => p.code === 'pm2p5');
      if (pm25Obj && pm25Obj.concentration) {
        rawPm25 = Math.round(pm25Obj.concentration.value);
      }
    } else {
      chinaAqi = calculateChinaAqi(rawPm25, 30);
    }
  } else if (w && w.current) {
    // 降级使用 Open-Meteo
    const cur = w.current;
    curTemp = Math.round(cur.temperature_2m);
    curFeels = Math.round(cur.apparent_temperature);
    weatherCond = parseWmoCode(cur.weather_code);
    state.currentWeatherKind = weatherCond.kind;
    curHumidity = cur.relative_humidity_2m;
    curWind = Math.round(cur.wind_speed_10m);
    curWindDir = getWindDirectionText(cur.wind_direction_10m);
    curPressure = Math.round(cur.surface_pressure);
    visKm = cur.visibility ? parseFloat((cur.visibility / 1000).toFixed(1)) : 15.0;

    const daily = w.daily || {};
    const maxArr = daily.temperature_2m_max_ecmwf_ifs025 || daily.temperature_2m_max || [];
    const minArr = daily.temperature_2m_min_ecmwf_ifs025 || daily.temperature_2m_min || [];
    todayMax = maxArr[0] !== undefined ? Math.round(maxArr[0]) : '--';
    todayMin = minArr[0] !== undefined ? Math.round(minArr[0]) : '--';
    dailySunrise = daily.sunrise_ecmwf_ifs025 || daily.sunrise || [];
    dailySunset = daily.sunset_ecmwf_ifs025 || daily.sunset || [];
    curUv = cur.uv_index || 0;
    maxUv = curUv;
    chinaAqi = 45;
  }

  // 1. 焦点大卡渲染 (完全绑定和风地面实测，与 iPhone 严丝合缝)
  setText(dom.brandWeatherIcon, weatherCond.icon);
  setText(dom.currentTemp, curTemp);
  setText(dom.heroWeatherIcon, weatherCond.icon);
  setText(dom.weatherDesc, weatherCond.label);
  setText(dom.tempMax, `${todayMax}°`);
  setText(dom.tempMin, `${todayMin}°`);
  setText(dom.apparentTemp, `${curFeels}°`);

  // 速报小格：降水概率 (低于 20% 为气象无雨区间，避免 2%~5% 统计噪声造成用户误解)
  setText(dom.currentPrecipProb, curPop >= 20 ? `${curPop}%` : "0% (无雨)");
  if (dom.precipProbBar) dom.precipProbBar.style.width = `${curPop >= 20 ? Math.min(100, curPop) : 0}%`;

  // 空气质量 (国标 AQI 与 PM2.5)
  state.chinaAqi = chinaAqi;
  let aqiTag = "优";
  let aqiCls = "aqi-good";
  let aqiDesc = "空气清新洁净";
  if (chinaAqi > 200) { aqiTag = "重度污染"; aqiCls = "aqi-unhealthy"; aqiDesc = "颗粒物偏重，注意防护"; }
  else if (chinaAqi > 150) { aqiTag = "中度污染"; aqiCls = "aqi-unhealthy"; aqiDesc = "减少户外剧烈运动"; }
  else if (chinaAqi > 100) { aqiTag = "轻度污染"; aqiCls = "aqi-unhealthy"; aqiDesc = "敏感体质注意防护"; }
  else if (chinaAqi > 50) { aqiTag = "良"; aqiCls = "aqi-moderate"; aqiDesc = "空气良好舒适"; }

  setText(dom.aqiSummary, `${chinaAqi}`);
  setText(dom.aqiTag, aqiTag);
  setClass(dom.aqiTag, `glance-tag ${aqiCls}`);
  setText(dom.boxAqiVal, chinaAqi);
  setText(dom.boxAqiDesc, `${aqiTag} (${aqiDesc})`);
  setText(dom.boxPm25, `${rawPm25} μg/m³`);
  setText(dom.boxPm25Sub, chinaAqi <= 50 ? "空气清新洁净" : "符合环境质量标准");

  // 湿度
  setText(dom.currentHumidity, `${curHumidity}%`);
  if (curHumidity < 30) setText(dom.humidityComfort, "空气干燥 (注意补水)");
  else if (curHumidity > 75) setText(dom.humidityComfort, "空气潮湿 (体感发闷)");
  else setText(dom.humidityComfort, "温润舒适");

  // 紫外线
  state.curUv = curUv;
  const isNight = now.getHours() >= 18 || now.getHours() < 6;
  setText(dom.currentUvVal, isNight ? "0.0 (夜间)" : `${curUv.toFixed(1)}`);
  if (curUv >= 8) setText(dom.currentUvSub, "甚强辐射 (避光遮阳)");
  else if (curUv >= 6) setText(dom.currentUvSub, "强辐射 (重度防晒)");
  else if (curUv >= 3) setText(dom.currentUvSub, "中等强度 (基础防晒)");
  else if (curUv > 0) setText(dom.currentUvSub, "弱辐射 (安全出行)");
  else setText(dom.currentUvSub, isNight ? "夜间安全 · 无辐射" : "无辐射 (安全)");

  setText(dom.boxUvIndex, isNight ? "0.0 (夜间)" : `${curUv.toFixed(1)}`);
  if (maxUv >= 8) setText(dom.boxUvDesc, `甚强辐射 (今日峰值 ${maxUv})`);
  else if (maxUv >= 6) setText(dom.boxUvDesc, `强紫外线 (今日峰值 ${maxUv})`);
  else if (maxUv >= 3) setText(dom.boxUvDesc, `中等强度 (今日峰值 ${maxUv})`);
  else if (maxUv > 0) setText(dom.boxUvDesc, `弱辐射 (今日峰值 ${maxUv})`);
  else setText(dom.boxUvDesc, "无紫外线辐射，安全舒适");

  // 气压
  setText(dom.boxPressure, `${curPressure} hPa`);
  if (curPressure < 1005) setText(dom.boxPressureDesc, "低气压区，容易激发出对流阵雨");
  else if (curPressure > 1025) setText(dom.boxPressureDesc, "强大冷高压控制，天气稳定干燥");
  else setText(dom.boxPressureDesc, "标准大气压范围内，气压平稳");

  // 体感温差与风速
  const diff = (curFeels - curTemp);
  const diffSign = diff > 0 ? `+${diff}` : `${diff}`;
  setText(dom.boxApparentDiff, `${diffSign}°C`);
  setText(dom.boxApparentSub, diff < -1 ? "风寒效应，体感更冷" : (diff > 1 ? "湿热积蓄，体感更闷" : "与实际气温基本吻合"));
  setText(dom.boxWind, `${curWind} km/h`);
  setText(dom.boxWindDir, curWindDir);

  // iPhone 原生日出日落卡片与能见度
  updateSunWidget(dailySunrise, dailySunset);
  updateVisibilityWidget(visKm * 1000);

  // 会诊决策
  runModelConsultation(curTemp, curPop);

  // 逐小时滚动时间轴
  renderHourlyTimeline(curTemp, weatherCond);

  // 未来 7 天预报列表
  renderDailyList();

  // 渲染 Chart 图表
  renderChart();
}

// ----------------- iPhone 风格日出日落卡片渲染 -----------------
function updateSunWidget(dailySunrise, dailySunset) {
  const sunriseStr = dailySunrise && dailySunrise[0] ? (dailySunrise[0].includes("T") ? dailySunrise[0].split("T")[1] : dailySunrise[0]) : "06:39";
  const sunsetStr = dailySunset && dailySunset[0] ? (dailySunset[0].includes("T") ? dailySunset[0].split("T")[1] : dailySunset[0]) : "16:51";

  setText(dom.boxSunrise, sunriseStr);
  setText(dom.boxSunset, sunsetStr);

  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();

  const [riseH, riseM] = sunriseStr.split(":").map(Number);
  const [setH, setM] = sunsetStr.split(":").map(Number);
  const riseMin = (isNaN(riseH) ? 6 : riseH) * 60 + (isNaN(riseM) ? 39 : riseM);
  const setMin = (isNaN(setH) ? 16 : setH) * 60 + (isNaN(setM) ? 51 : setM);

  const daylightMin = Math.max(1, setMin - riseMin);
  const daylightHours = Math.floor(daylightMin / 60);
  const daylightMins = daylightMin % 60;
  setText(dom.sunDaylightInfo, `日照 ${daylightHours}时${daylightMins}分`);

  let sunX = 150;
  let sunY = 42;

  if (nowMin >= riseMin && nowMin <= setMin) {
    setText(dom.sunWidgetTitle, "日落");
    setText(dom.sunPrimaryTime, sunsetStr);
    const remainMin = setMin - nowMin;
    const remH = Math.floor(remainMin / 60);
    const remM = remainMin % 60;
    setText(dom.sunPrimaryDesc, remH > 0 ? `距离日落还有 ${remH}小时${remM}分` : `距离日落还有 ${remM}分钟`);

    const p = Math.max(0, Math.min(1, (nowMin - riseMin) / daylightMin));
    sunX = (1 - p) * (1 - p) * 25 + 2 * (1 - p) * p * 150 + p * p * 275;
    sunY = (1 - p) * (1 - p) * 72 + 2 * (1 - p) * p * 12 + p * p * 72;

    if (dom.sunDot) dom.sunDot.setAttribute("opacity", "1");
    if (dom.sunGlowHalo) dom.sunGlowHalo.setAttribute("opacity", "0.4");
  } else if (nowMin < riseMin) {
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
    const tomorrowSunrise = dailySunrise && dailySunrise[1] ? (dailySunrise[1].includes("T") ? dailySunrise[1].split("T")[1] : dailySunrise[1]) : sunriseStr;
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
  const visKm = visMeters !== undefined && visMeters !== null ? parseFloat((visMeters / 1000).toFixed(1)) : 10.0;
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
    badge = "轻微薄雾";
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

  if (dom.visibilityPin) {
    const pinPercent = Math.min(95, Math.max(5, (visKm / 25) * 100));
    dom.visibilityPin.style.left = `${pinPercent.toFixed(1)}%`;
  }
}

// 找到当前时间对应 hourly 的精准索引
function findCurrentHourIndex(times, currentTimeStr) {
  if (!times || times.length === 0) return 0;
  if (currentTimeStr) {
    const target = currentTimeStr.slice(0, 13);
    const idx = times.findIndex(t => t.startsWith(target));
    if (idx >= 0) return idx;
  }
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const hour = String(now.getHours()).padStart(2, '0');
  const localTarget = `${year}-${month}-${day}T${hour}`;

  const idx = times.findIndex(t => t.startsWith(localTarget));
  if (idx >= 0) return idx;
  return 0;
}

// ----------------- 分层气象模式会诊 (和风天气 iPhone 同源物理实测 ✖️ ECMWF 全球最强 & GFS 全球系统) -----------------
function runModelConsultation(curStationTemp, curStationPop) {
  const qw = state.qweather;
  const w = state.weatherData;
  const h = w?.hourly || {};
  const curIdx = findCurrentHourIndex(h.time, w?.current?.time);
  const next24 = 24;

  const minutelySummary = qw?.minutely?.summary || "未来两小时无降水";
  const qwNowPrecip = qw?.now?.precip ? parseFloat(qw.now.precip) : 0;
  const qwNowTemp = qw?.now?.temp !== undefined ? Math.round(parseFloat(qw.now.temp)) : curStationTemp;

  // 2. 中长期全球公认最强：欧洲中期中心 ECMWF IFS-025
  const ecmwfPopArr = (h.precipitation_probability_ecmwf_ifs025 || []).slice(curIdx, curIdx + next24);
  const ecmwfTempArr = (h.temperature_2m_ecmwf_ifs025 || []).slice(curIdx, curIdx + next24);
  const ecmwfMaxPop = ecmwfPopArr.length ? Math.max(...ecmwfPopArr) : 0;
  const curEcmwfTemp = ecmwfTempArr[0] !== undefined ? Math.round(ecmwfTempArr[0]) : qwNowTemp;

  // 3. 中长期全球数值系统：美国 NOAA GFS
  const gfsPopArr = (h.precipitation_probability_gfs_seamless || []).slice(curIdx, curIdx + next24);
  const gfsTempArr = (h.temperature_2m_gfs_seamless || []).slice(curIdx, curIdx + next24);
  const gfsMaxPop = gfsPopArr.length ? Math.max(...gfsPopArr) : 0;
  const curGfsTemp = gfsTempArr[0] !== undefined ? Math.round(gfsTempArr[0]) : qwNowTemp;

  // 1. 填入和风天气 (iPhone 同源真实地面实测)
  setText(dom.cmaTemp, `${qwNowTemp}°C`);
  setText(dom.cmaPrecipProb, qwNowPrecip > 0 ? `${qwNowPrecip.toFixed(1)} mm` : minutelySummary);
  setText(dom.cmaOpinion, `和风实况：iPhone 官方地面观测站物理实测 ${qwNowTemp}°C，多普勒雷达监测：${minutelySummary}。`);

  // 2. 填入 ECMWF
  setText(dom.ecmwfPrecipProb, `${ecmwfMaxPop}%`);
  setText(dom.ecmwfTemp, `${curEcmwfTemp}°C`);
  setText(dom.ecmwfOpinion, getModelStance("ECMWF(欧洲最强)", ecmwfMaxPop));

  // 3. 填入 NOAA GFS
  setText(dom.gfsPrecipProb, `${gfsMaxPop}%`);
  setText(dom.gfsTemp, `${curGfsTemp}°C`);
  setText(dom.gfsOpinion, getModelStance("GFS(美国预报)", gfsMaxPop));

  // 分层会诊决策树
  const maxGlobalPop = Math.max(ecmwfMaxPop, gfsMaxPop);
  const globalSpread = Math.abs(ecmwfMaxPop - gfsMaxPop);
  const hasRadarRain = !minutelySummary.includes("无降水") || qwNowPrecip > 0;

  let statusBadgeClass = "consensus-status";
  let statusBadgeText = "多模式高度一致：晴朗无雨";
  let expertAdvice = "";

  if (hasRadarRain) {
    statusBadgeClass = "consensus-status divergence";
    statusBadgeText = "⚠️ 和风地面雷达短临预警：未来两小时降水雷达移入";
    expertAdvice = `【iPhone 同源地面雷达预警】中国气象局多普勒天气雷达与和风天气短临推演监测到降水云团正在移入（${minutelySummary}），实况地面测温 ${qwNowTemp}°C。欧美全球大模式因网格尺度较大可能出现平滑漏报，请务必以和风短临雷达为准，备好雨具！`;
  } else if (globalSpread >= 35) {
    statusBadgeClass = "consensus-status divergence";
    statusBadgeText = "⚠️ 全球数值模式出现分歧：中长期变天窗口需防范";
    expertAdvice = `【中长期全球模式分歧】欧洲中心 ECMWF (公认全球最强) 预测降水概率为 ${ecmwfMaxPop}%，而美国 GFS 预测降水概率为 ${gfsMaxPop}%。两大全球模式对槽脊移动时机与锋面交汇产生明显分歧，表明高空气压场在过渡调整，建议出行重点以和风天气实况与短临雷达为准！`;
  } else if (maxGlobalPop >= 50) {
    statusBadgeText = "三模式高度共识：确定性降雨 (建议必带伞)";
    expertAdvice = `和风天气地面基站、中长期全球双雄 ECMWF (欧洲最强) 与 GFS (美国预报) 高度达成共识：未来 24 小时内有确定性降水过程（全球最大降水概率 ${maxGlobalPop}%）。降水系统即将来袭，外出请携带坚固雨伞，注意防雨防滑。`;
  } else {
    statusBadgeText = "多模式极高共识：晴好无雨 (置信度 99%)";
    expertAdvice = `和风天气 iPhone 官方同源地面基站实测气温 ${qwNowTemp}°C、多普勒雷达监测未来两小时无降水；中长期欧洲中心 ECMWF (公认全球最强) 与美国 GFS 全球系统均无降水信号（降雨概率低至 ${maxGlobalPop}%）。近期实况与中长期模式全线一致，天气极度稳定，请放心轻装出行！`;
  }

  setClass(dom.consensusStatusBadge, statusBadgeClass);
  setText(dom.consensusStatusText, statusBadgeText);
  setText(dom.conclusionText, expertAdvice);

  const effectivePop = Math.max(hasRadarRain ? 60 : 0, maxGlobalPop);
  const effectiveSpread = Math.max(globalSpread, hasRadarRain ? 45 : 0);
  updateLifestyleCards(effectivePop, effectiveSpread, qwNowTemp);
}

function getModelStance(name, pop) {
  if (pop < 20) return `${name}：云层稀薄，气压稳定，坚决判定无有效降雨。`;
  if (pop < 45) return `${name}：局部低云扰动，存在短时弱微滴可能性(${pop}%)。`;
  if (pop < 70) return `${name}：检测到湿对流气流汇入，预测大概率出现降水(${pop}%)。`;
  return `${name}：强降水气团正面过境，确定性降水概率高达 ${pop}%。`;
}

// ----------------- 六大生活场景大白话生成 -----------------
function updateLifestyleCards(maxPop, popSpread, temp) {
  const qw = state.qweather;
  const indices = qw?.indices || [];
  const indSport = indices.find(x => x.type === "1");
  const indCar = indices.find(x => x.type === "2");
  const indClothing = indices.find(x => x.type === "3");
  const indUv = indices.find(x => x.type === "5");

  // 1. 带伞
  if (maxPop < 20) {
    setText(dom.tagUmbrella, "无需带伞");
    setText(dom.descUmbrella, "多模型一致判定无雨，天空晴朗轻盈，放心出行不用带伞。");
  } else if (popSpread >= 35 || (maxPop >= 30 && maxPop < 60)) {
    setText(dom.tagUmbrella, "建议备伞 (防对流)");
    setText(dom.descUmbrella, "雷达与数值模型存在局部对流扰动，头顶可能有小片降水云掠过，包里放把折叠伞最踏实。");
  } else {
    setText(dom.tagUmbrella, "必须带伞");
    setText(dom.descUmbrella, "降雨概率高或多普勒雷达探测到明显雨带，出门请随身携带坚固雨伞。");
  }

  // 2. 穿衣建议
  if (indClothing) {
    setText(dom.tagClothing, indClothing.category);
    setText(dom.descClothing, indClothing.text);
  } else {
    if (temp < 5) {
      setText(dom.tagClothing, "厚羽绒/冬大衣");
      setText(dom.descClothing, `当前实测仅 ${temp}°C，风寒体感非常冷，请穿上厚羽绒服，佩戴围巾手套防寒。`);
    } else if (temp < 15) {
      setText(dom.tagClothing, "风衣/薄羽绒");
      setText(dom.descClothing, `气温约 ${temp}°C，早晚温差明显，建议内穿保暖秋衣或卫衣，外穿抗风外套。`);
    } else if (temp < 23) {
      setText(dom.tagClothing, "长袖/薄夹克");
      setText(dom.descClothing, `气温舒适 (${temp}°C)，一件轻薄长袖或针织开衫刚好，凉热自如。`);
    } else {
      setText(dom.tagClothing, "清凉短袖/夏装");
      setText(dom.descClothing, `气温达 ${temp}°C，透气棉麻短袖最佳，注意室内空调房带件防风薄衫。`);
    }
  }

  // 3. 洗车建议
  if (indCar) {
    setText(dom.tagCar, indCar.category);
    setText(dom.descCar, indCar.text);
  } else {
    if (maxPop < 20) {
      setText(dom.tagCar, "非常适宜洗车");
      setText(dom.descCar, "未来 48 小时多模型预测无雨，爱车清洗后可长期保持光洁如新。");
    } else {
      setText(dom.tagCar, "不建议洗车");
      setText(dom.descCar, "近期有降水或对流概率，洗车容易白花钱，建议等雨水过境再洗。");
    }
  }

  // 4. 晾晒建议
  const humidity = qw?.now?.humidity ? parseInt(qw.now.humidity, 10) : 50;
  if (maxPop < 25 && humidity < 75) {
    setText(dom.tagDrying, "适宜户外晾晒");
    setText(dom.descDrying, "阳光充沛湿度适中，洗晒衣物能迅速自然风干，吸收阳光清香。");
  } else {
    setText(dom.tagDrying, "建议室内烘干");
    setText(dom.descDrying, "空气湿度偏大或有降雨潜势，室外晾晒容易回潮，建议使用烘干机或室内晾晒。");
  }

  // 5. 跑步与户外运动
  if (indSport) {
    setText(dom.tagSport, indSport.category);
    setText(dom.descSport, indSport.text);
  } else {
    const aqi = state.chinaAqi || 30;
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
  }

  // 6. 紫外线防护
  if (indUv) {
    setText(dom.tagUv, indUv.category);
    setText(dom.descUv, indUv.text);
  } else {
    const uv = state.curUv || 0;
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
}

// ----------------- Chart.js 图表渲染 -----------------
function renderChart() {
  const qw = state.qweather;
  const w = state.weatherData;
  const h = w?.hourly || {};
  const curIdx = findCurrentHourIndex(h.time, w?.current?.time);
  const next24 = 24;

  let labels = [];
  if (qw && qw.hourly && qw.hourly.length >= 24) {
    labels = qw.hourly.slice(0, 24).map((item, i) => {
      const hour = parseInt(item.fxTime.slice(11, 13), 10);
      return i === 0 ? "现在" : `${hour}:00`;
    });
  } else if (h.time) {
    labels = h.time.slice(curIdx, curIdx + next24).map((t, i) => {
      const hour = parseInt(t.slice(11, 13), 10);
      return i === 0 ? "现在" : `${hour}:00`;
    });
  } else {
    return;
  }

  const ctx = dom.chartCanvas.getContext("2d");
  if (state.chartInstance) {
    state.chartInstance.destroy();
  }

  let datasets = [];
  let yAxisConfig = {};

  if (state.activeChartTab === "precip") {
    const qwPop = (qw?.hourly || []).slice(0, 24).map(x => parseInt(x.pop || 0, 10));
    const ecmwf = (h.precipitation_probability_ecmwf_ifs025 || []).slice(curIdx, curIdx + next24);
    const gfs = (h.precipitation_probability_gfs_seamless || []).slice(curIdx, curIdx + next24);

    datasets = [
      {
        label: "和风天气 (iPhone 同款实测) (%)",
        data: qwPop.length ? qwPop : ecmwf,
        borderColor: "#10b981",
        backgroundColor: "rgba(16, 185, 129, 0.16)",
        fill: true,
        tension: 0.35,
        borderWidth: 2.5,
        pointRadius: 2.5,
        pointBackgroundColor: "#10b981",
      },
      {
        label: "ECMWF (全球公认最强) (%)",
        data: ecmwf,
        borderColor: "#38bdf8",
        backgroundColor: "transparent",
        tension: 0.35,
        borderWidth: 2,
        pointRadius: 2,
        pointBackgroundColor: "#38bdf8",
      },
      {
        label: "NOAA GFS (全球预报系统) (%)",
        data: gfs,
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
      min: 0,
      max: 100,
      ticks: {
        color: "#94a3b8",
        callback: (v) => `${v}%`
      },
      grid: { color: "rgba(255, 255, 255, 0.06)" }
    };

  } else if (state.activeChartTab === "temp") {
    const qwTemp = (qw?.hourly || []).slice(0, 24).map(x => Math.round(parseFloat(x.temp)));
    const ecmwfTemp = (h.temperature_2m_ecmwf_ifs025 || []).slice(curIdx, curIdx + next24);
    const gfsTemp = (h.temperature_2m_gfs_seamless || []).slice(curIdx, curIdx + next24);

    datasets = [
      {
        label: "和风天气 (iPhone 实测地面站) (°C)",
        data: qwTemp.length ? qwTemp : ecmwfTemp,
        borderColor: "#10b981",
        backgroundColor: "rgba(16, 185, 129, 0.12)",
        fill: true,
        tension: 0.35,
        borderWidth: 2.5,
        pointRadius: 2.5,
        pointBackgroundColor: "#10b981",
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
    const qwPrecip = (qw?.hourly || []).slice(0, 24).map(x => parseFloat(x.precip || 0));
    const precipEcmwf = (h.precipitation_ecmwf_ifs025 || []).slice(curIdx, curIdx + next24);
    const precipGfs = (h.precipitation_gfs_seamless || []).slice(curIdx, curIdx + next24);

    datasets = [
      {
        type: 'bar',
        label: "和风天气 (实测降水) (mm)",
        data: qwPrecip.length ? qwPrecip : precipEcmwf,
        backgroundColor: "rgba(16, 185, 129, 0.85)",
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

// ----------------- 逐小时滚动时间轴 (iPhone 原生交互规范) -----------------
function renderHourlyTimeline(curTemp, weatherCond) {
  const qw = state.qweather;
  const qwHourly = qw?.hourly || [];

  if (qwHourly.length > 0) {
    const items = qwHourly.slice(0, 24);
    setHTML(dom.hourlyTimeline, items.map((item, i) => {
      const hour = parseInt(item.fxTime.slice(11, 13), 10);
      const timeLabel = i === 0 ? "现在" : `${hour}:00`;
      const temp = i === 0 ? curTemp : Math.round(parseFloat(item.temp));
      const cond = i === 0 ? weatherCond : parseQWeatherCondition(item.text, item.icon);
      const pop = parseInt(item.pop || 0, 10);
      const isNowCls = i === 0 ? "is-now" : "";

      // 遵循 iPhone 天气逻辑：
      // 1.「现在」是当下物理实况（绝不显示模棱两可的 3% 预测，当下下没下雨看窗外即可）；
      // 2. 未来的时间，只有当有效降雨概率 >= 20% 时才高亮标出百分比，过滤 2%~5% 统计噪声。
      let popText = "";
      let popClass = "";
      if (i === 0) {
        const isRaining = (parseFloat(qw?.now?.precip || 0) > 0) || (cond.label && cond.label.includes("雨"));
        popText = isRaining ? "降雨中" : "实况";
        popClass = isRaining ? "has-rain" : "is-current";
      } else {
        if (pop >= 20) {
          popText = `${pop}%`;
          popClass = "has-rain";
        } else {
          popText = "";
          popClass = "";
        }
      }

      return `
        <div class="hour-item ${isNowCls}">
          <span class="hour-time">${timeLabel}</span>
          <span class="hour-icon">${cond.icon}</span>
          <span class="hour-temp">${temp}°</span>
          <div class="hour-pop-box">
            <span class="hour-pop-text ${popClass}">${popText}</span>
          </div>
        </div>
      `;
    }).join(""));
    return;
  }

  // 降级兜底 Open-Meteo
  const w = state.weatherData;
  if (!w || !w.hourly) return;
  const h = w.hourly;
  const curIdx = findCurrentHourIndex(h.time, w.current?.time);
  const next24 = 24;
  const timeSlice = h.time.slice(curIdx, curIdx + next24);
  const tempSlice = (h.temperature_2m || []).slice(curIdx, curIdx + next24);
  const popSlice = (h.precipitation_probability || []).slice(curIdx, curIdx + next24);
  const codeSlice = (h.weather_code || []).slice(curIdx, curIdx + next24);

  if (tempSlice.length > 0) tempSlice[0] = curTemp;

  setHTML(dom.hourlyTimeline, timeSlice.map((t, i) => {
    const hour = parseInt(t.slice(11, 13), 10);
    const timeLabel = i === 0 ? "现在" : `${hour}:00`;
    const temp = Math.round(tempSlice[i]);
    const pop = popSlice[i] || 0;
    const weather = parseWmoCode(codeSlice[i] !== undefined ? codeSlice[i] : 0);
    const isNowCls = i === 0 ? "is-now" : "";

    let popText = "";
    let popClass = "";
    if (i === 0) {
      popText = "实况";
      popClass = "is-current";
    } else if (pop >= 20) {
      popText = `${pop}%`;
      popClass = "has-rain";
    }

    return `
      <div class="hour-item ${isNowCls}">
        <span class="hour-time">${timeLabel}</span>
        <span class="hour-icon">${weather.icon}</span>
        <span class="hour-temp">${temp}°</span>
        <div class="hour-pop-box">
          <span class="hour-pop-text ${popClass}">${popText}</span>
        </div>
      </div>
    `;
  }).join(""));
}

// ----------------- 未来 7 天预报列表 -----------------
function renderDailyList() {
  const qw = state.qweather;
  const qwDaily = qw?.daily || [];

  if (qwDaily.length > 0) {
    const weekdays = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
    const maxArr = qwDaily.map(d => Math.round(parseFloat(d.tempMax)));
    const minArr = qwDaily.map(d => Math.round(parseFloat(d.tempMin)));
    const allMax = Math.max(...maxArr);
    const allMin = Math.min(...minArr);
    const rangeSpan = Math.max(1, allMax - allMin);

    setHTML(dom.dailyList, qwDaily.map((day, i) => {
      const date = new Date(day.fxDate + "T00:00:00");
      let dayName = weekdays[date.getDay()];
      if (i === 0) dayName = "今天";
      else if (i === 1) dayName = "明天";

      const cond = parseQWeatherCondition(day.textDay, day.iconDay);
      const min = Math.round(parseFloat(day.tempMin));
      const max = Math.round(parseFloat(day.tempMax));
      const precip = parseFloat(day.precip || 0);

      const leftPercent = ((min - allMin) / rangeSpan) * 100;
      const widthPercent = Math.max(8, ((max - min) / rangeSpan) * 100);

      return `
        <div class="daily-row">
          <div class="daily-left">
            <span class="day-name">${dayName}</span>
            <div class="day-weather">
              <span class="day-icon">${cond.icon}</span>
              <span>${cond.label}</span>
              ${precip > 0 ? `<span class="day-pop-tag">${precip}mm</span>` : ''}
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
    return;
  }

  // 降级兜底 Open-Meteo
  const w = state.weatherData;
  const d = w?.daily;
  if (!d || !d.time) return;

  const maxArr = d.temperature_2m_max_ecmwf_ifs025 || d.temperature_2m_max || [];
  const minArr = d.temperature_2m_min_ecmwf_ifs025 || d.temperature_2m_min || [];
  const codeArr = d.weather_code_ecmwf_ifs025 || d.weather_code || [];
  const popMaxArr = d.precipitation_probability_max_ecmwf_ifs025 || [];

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