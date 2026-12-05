# SkyCast Pro: Multi-Model Ensemble Micro-Meteorological Diagnostic System
> **An Open-Architecture Numerical Weather Prediction (NWP) Consensus Framework for Urban Micro-Climate & Convective Discrepancy Analysis**

[![License](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![NWP-Models](https://img.shields.io/badge/Models-ECMWF%20%7C%20GFS%20%7C%20ICON-brightgreen.svg)]()
[![Resolution](https://img.shields.io/badge/Grid-High%20Resolution%20%280.1%C2%B0%29-orange.svg)]()
[![Architecture](https://img.shields.io/badge/Client-Edge%20Computing-purple.svg)]()
[![PWA-Ready](https://img.shields.io/badge/Platform-Web%20%2F%20Mobile%20PWA-teal.svg)]()

---

## 🔬 Abstract & Architectural Motivation

Traditional commercial meteorological applications routinely suffer from **single-model divergence and spatial averaging truncation**—manifesting in localized "false positive" or "missed trigger" precipitation forecasts. 

**SkyCast Pro** is designed as a lightweight, zero-latency micro-meteorological diagnostic dashboard. By concurrently ingesting open telemetry from the world's foremost deterministic and global ensemble numerical weather prediction (NWP) suites, the engine executes real-time cross-validation, spread diagnostics, and bio-meteorological index derivation directly at the client edge.

```
                              ┌───────────────────────────────────┐
                              │     User Centric Edge Terminal    │
                              │    (GPS Geolocation / Sub-Km)     │
                              └─────────────────┬─────────────────┘
                                                │ Async Telemetry Ingestion
                 ┌──────────────────────────────┼──────────────────────────────┐
                 ▼                              ▼                              ▼
    ┌─────────────────────────┐   ┌──────────────────────────┐   ┌──────────────────────────┐
    │     ECMWF IFS-025       │   │         NOAA GFS         │   │         DWD ICON         │
    │  European Medium-Range  │   │  Global Forecast System  │   │   Deutscher Wetterdienst │
    │    (Global Benchmark)   │   │  (High-Freq Convective)  │   │ (Non-Hydrostatic Grid)   │
    └────────────┬────────────┘   └─────────────┬────────────┘   └─────────────┬────────────┘
                 │                              │                              │
                 └──────────────────────┬───────┴──────────────────────────────┘
                                        ▼
                     ┌──────────────────────────────────────┐
                     │ Multi-Model Discrepancy Diagnoser   │
                     │  • Variance Threshold Voting         │
                     │  • Convective Uncertainty Detection  │
                     └──────────────────┬───────────────────┘
                                        ▼
                     ┌──────────────────────────────────────┐
                     │  Bio-Meteorological Decision Engine  │
                     │  • Apparent Wind-Chill / Humidex     │
                     │  • Precipitation Telemetry Mapping   │
                     │  • US AQI Atmospheric Dispersion     │
                     └──────────────────────────────────────┘
```

---

## ⚡ Key Engineered Capabilities

### 1. Tri-Model Ensemble Consensus (三源数值预报交叉会诊)
* **ECMWF (IFS-025)**: Synoptic-scale global reference model with state-of-the-art 4D-Var data assimilation.
* **NOAA NCEP GFS**: Rapid-refresh dynamic suite with sensitive tropospheric convective triggers.
* **DWD ICON**: Non-hydrostatic high-resolution grid formulation optimized for mesoscale boundary layer shifts.
* **Discrepancy Alarm Mechanism**: When model variance $\sigma^2_{\text{pop}} \ge \delta_{\text{threshold}}$, the diagnostic engine flags an active *Convective Divergence State*, mitigating blind faith in single-source precipitation forecasts.

### 2. Edge-Computed Biometeorological Indices (微气象生化指标解算)
* **Heat Index / Wind-Chill Dynamic Synthesis**: Non-linear temperature perception calculated against near-surface barometric pressure and vapor pressure deficits.
* **48-Hour Vehicle Cleanliness Index (VCI)**: Predictive wash-durability derived from consecutive dry-window probability integrals.
* **Atmospheric Particulate Stratification**: Real-time integration of US EPA AQI, PM2.5, and boundary layer optical visibility.

### 3. Client-Side High-Frequency Telemetry & Visualization
* **Zero-Backend Footprint**: Pure HTML5 / CSS3 / ES2022 implementation; zero server maintenance costs.
* **Fluid Dynamic Canvas Particle Stream**: Weather-state driven kinetic particle engine reflecting ambient precipitation vectors.
* **Multi-Scale Charting**: Synchronous multi-curve interpolation rendered via accelerated canvas pipelines.

---

## 🛠️ Data Pipeline & NWP Interfaces

| Operational Model | Operating Agency | Horizontal Grid Resolution | Update Frequency | Primary Strength |
| :--- | :--- | :--- | :--- | :--- |
| **IFS (ECMWF)** | European Centre for Medium-Range Weather Forecasts | ~0.25° (~25 km) | 6h cycle / 4D-Var | Synoptic predictability, global top accuracy |
| **GFS** | NOAA National Centers for Environmental Prediction | ~0.25° / Seamless | 6h cycle / Dynamic hybrid | Fast convective trigger & airmass fronts |
| **ICON** | Deutscher Wetterdienst (Germany) | ~13 km (Global) / Grid-point | 3h / 6h cycle | Non-hydrostatic mesoscale resolution |
| **Air Quality Suite** | Copernicus Atmosphere Monitoring Service / Open-AQ | Lat/Lon Grid | Hourly re-analysis | Micro-particulate ($PM_{2.5}, PM_{10}$) tracking |

---

## 🚀 Deployment & Local Operation

### Local Sandbox Run
No compile step or toolchain required. The application runs natively in any standard ECMAScript-compliant browser:

```bash
# Clone the repository
git clone https://github.com/shxfmei/skycast-weather.git
cd skycast-weather

# Serve with any lightweight HTTP daemon
python3 -m http.server 8080
# Open http://localhost:8080 in your browser
```

### Production Edge Hosting (GitHub Pages)
The repository is architected for zero-configuration static edge deployment:
1. Navigate to **Settings** $\rightarrow$ **Pages**.
2. Select Source: `Deploy from a branch` $\rightarrow$ Branch: `gh-pages` (or `main`) $\rightarrow$ `/ (root)`.
3. The dashboard goes live globally with TLS enabled via GitHub's CDN.

---

## 📜 Intellectual Property & Disclaimer
* Meteorological raw telemetry ingested via Open-Meteo High-Resolution Open Data Interfaces under non-commercial open research agreements.
* Released under the permissive **MIT License**. Built for personal micro-climate analytics and meteorological consensus modeling.
