# AI & Agricultural Intelligence Architecture — OLHO Platform

**Document Version:** 1.0.0  
**Status:** IMPLEMENTED (Phase 2A Checkpoint Deliverable)  
**Author:** AI & Agricultural Intelligence Engineering Worker  
**Target System:** OLHO Rural Management Single-Page Application (SPA)  
**Target Ecosystem:** Brazilian Agribusiness (Pecuária de Corte e Leite, Grãos e Pastagens)  
**Primary Integration Surfaces:** Open-Meteo Telemetry API, NF-e XML/PDF Fiscal Ingestion, Livestock Zootechnical Engine, Supabase PostgreSQL / IndexedDB Client Storage.

---

## 1. Executive Summary & Strategic Foundations

### 1.1 Mission and Paradigm
The mission of the **OLHO AI & Agricultural Intelligence Engine** is to transform the OLHO platform from a passive recording tool into an **active, edge-computed, operational decision-support system** for Brazilian agricultural and livestock producers.

Traditional farm management software acts as a static ledger, burdening producers with manual data entry without providing immediate operational utility. OLHO reverses this paradigm by executing continuous, real-time diagnostic and predictive models on the client device. Every piece of ingested data—whether an Open-Meteo weather telemetry packet, a livestock weighing record, or an NF-e XML invoice—is instantly processed to answer four critical management questions:
1. **"What is happening right now across my pastures and fields?"** (Real-time diagnostic)
2. **"What immediate operational hazards exist today?"** (Risk alerting & constraint verification)
3. **"What is the projected biological and economic trajectory?"** (Predictive zootechnics & cashflow)
4. **"What precise action should the farm manager take next?"** (Prescriptive decision-support)

```
┌───────────────────────────────────────────────────────────────────────────────────┐
│                           OLHO INTELLIGENCE ENGINE                                │
│                                                                                   │
│   ┌─────────────────────┐   ┌──────────────────────┐   ┌──────────────────────┐   │
│   │    Agro-Climatic    │   │  Zootechnic & Herd   │   │  Fiscal & Financial  │   │
│   │ Telemetry Engine    │   │   Growth Engine      │   │ Ingestion Classifier │   │
│   └──────────┬──────────┘   └──────────┬───────────┘   └──────────┬───────────┘   │
│              │                         │                          │               │
│              ▼                         ▼                          ▼               │
│   ┌───────────────────────────────────────────────────────────────────────────┐   │
│   │              Client-Side Deterministic & Heuristic Pipelines              │   │
│   │          (Delta T, THI, GMD, Pasture UA/ha, NCM/CFOP Tokenizer)           │   │
│   └─────────────────────────────────────┬─────────────────────────────────────┘   │
│                                         │                                         │
│                                         ▼                                         │
│   ┌───────────────────────────────────────────────────────────────────────────┐   │
│   │                   Prescriptive Action & Alert Dispatch                    │   │
│   │         (Spraying Windows, Heat Stress, Slaughter Target, Audits)         │   │
│   └───────────────────────────────────────────────────────────────────────────┘   │
└───────────────────────────────────────────────────────────────────────────────────┘
```

### 1.2 Non-Negotiable Architectural Principles
1. **Zero-Latency Client Execution & Privacy by Design**: All primary analytical calculations, psychrometric conversions, keyword classifications, and herd trajectory models execute on the client runtime (vanilla ES Modules / Web Workers). Proprietary farm data remains in the user's secure tenant boundary.
2. **Mathematical & Agronomic Rigor**: Algorithms strictly adhere to recognized scientific standards (Embrapa, FAO-56, ASAE/ASABE S572, INMET, and published psychrometric formulations).
3. **Absolute Offline Resilience**: Core intelligence algorithms function identically when disconnected from the internet, utilizing cached telemetry, persistent IndexedDB stores, and deterministic fallback models.
4. **Explainable AI (No Black Boxes)**: Every alert, recommendation, or classification provides a clear, inspectable rationale (e.g., displaying the exact Delta T value or NCM rule that triggered the recommendation).

---

## 2. Agro-Climatic Intelligence Engine

The Agro-Climatic Intelligence Engine processes multi-variable atmospheric telemetry from the Open-Meteo API, turning raw meteorological readings into actionable agronomic spraying windows, livestock bioclimatic comfort alerts, and fungal disease vulnerability indices.

### 2.1 Telemetry Ingestion Pipeline
The telemetry service ingests hourly forecasts and real-time parameters based on the farm's geographic coordinates ($\text{Latitude}, \text{Longitude}$) or registered IBGE municipality:
- Dry-bulb Temperature ($T_{db}$ in $^\circ\text{C}$)
- Relative Humidity ($\text{RH}$ in $\%$)
- Wind Speed at 10m ($v_{10m}$ in $\text{km/h}$) and Wind Gusts ($v_{\text{gust}}$)
- Atmospheric Pressure ($P_{\text{atm}}$ in $\text{hPa}$)
- Precipitation & Probability of Precipitation ($\text{mm}$ and $\text{PoP} \in [0, 100\%]$)
- Cloud Cover ($\%$) & Solar Radiation ($\text{W/m}^2$)

---

### 2.2 Psychrometric Formulations & Delta T ($\Delta T$) Engine

#### Agronomic Significance
$\Delta T$ (Delta T) is the globally accepted standard metric for evaluating agricultural spraying conditions. It represents the difference between the dry-bulb temperature and the wet-bulb temperature:
$$\Delta T = T_{db} - T_{wb}$$

Delta T directly correlates with the evaporation rate of droplets between the sprayer nozzle and the target canopy:
- **$\Delta T < 2^\circ\text{C}$ (Low Evaporation / High Humidity)**: Droplets do not evaporate, leading to excessive droplet survival, runoff, wash-off, and chemical degradation when combined with morning dew. High risk for systemic fungicide/herbicide loss.
- **$2^\circ\text{C} \le \Delta T \le 8^\circ\text{C}$ (Optimal Window)**: Ideal droplet survival, optimal stomatal absorption, minimal evaporation, and predictable deposition.
- **$8^\circ\text{C} < \Delta T \le 10^\circ\text{C}$ (Marginal Window)**: Elevated droplet evaporation. Coarser droplet spectrum (larger VMD - Volume Median Diameter) and drift-reduction adjuvants required.
- **$\Delta T > 10^\circ\text{C}$ (Prohibitive Window)**: Extreme evaporation rate. Droplets shrink rapidly into driftable fines ($< 100\,\mu\text{m}$), active ingredients crystallize before foliar uptake, causing catastrophic product loss and severe off-target drift.

```
       DELTA T (°C) SPRAYING WINDOW SPECTRUM
 0°C        2°C                      8°C         10°C
 ┌───────────┬────────────────────────┬───────────┬───────────────►
 │  EVITE    │        IDEAL           │  ATENÇÃO  │  PROIBITIVO   │
 │Sobrevivên-│   Janela Perfeita      │ Gotas     │ Rápida evap.  │
 │cia excessi-│  de Aplicação         │ grossas + │ Crista-       │
 │va de gotas│                        │ adjuvante │ lização       │
 └───────────┴────────────────────────┴───────────┴───────────────┘
```

#### Mathematical Calculation Pipeline (Client-Side)

1. **Saturation Vapor Pressure ($e_s$)**:
   Calculated using the Tetens equation for water:
   $$e_s(T_{db}) = 0.61078 \times \exp\left(\frac{17.27 \times T_{db}}{T_{db} + 237.3}\right) \quad [\text{kPa}]$$

2. **Actual Vapor Pressure ($e_a$)**:
   Derived from relative humidity:
   $$e_a = e_s(T_{db}) \times \frac{\text{RH}}{100} \quad [\text{kPa}]$$

3. **Dew Point Temperature ($T_{dp}$)**:
   Derived via the inverse Magnus formulation:
   $$\alpha(T_{db}, \text{RH}) = \frac{17.27 \times T_{db}}{T_{db} + 237.3} + \ln\left(\frac{\text{RH}}{100}\right)$$
   $$T_{dp} = \frac{237.3 \times \alpha(T_{db}, \text{RH})}{17.27 - \alpha(T_{db}, \text{RH})} \quad [^\circ\text{C}]$$

4. **Wet-Bulb Temperature ($T_{wb}$)**:
   Computed using the Stull (2011) empirical psychrometric approximation (accurate to $\pm 0.3^\circ\text{C}$ across standard agricultural ranges):
   $$\begin{aligned}
   T_{wb} = \; & T_{db} \times \arctan\left(0.151977 \times \sqrt{\text{RH} + 8.313659}\right) \\
   & + \arctan(T_{db} + \text{RH}) - \arctan(\text{RH} - 1.676331) \\
   & + 0.00391838 \times (\text{RH})^{3/2} \times \arctan(0.023101 \times \text{RH}) \\
   & - 4.686035 \quad [^\circ\text{C}]
   \end{aligned}$$

5. **Delta T Computation**:
   $$\Delta T = T_{db} - T_{wb}$$

---

### 2.3 Comprehensive Operational Spraying Window Matrix

The engine combines $\Delta T$, Wind Speed ($v$), Temperature ($T$), and Precipitation Risk into an overall operational status:

| Parameter | Optimal Range | Caution / Marginal | Prohibitive / Danger | Agronomic Consequence |
|---|---|---|---|---|
| **Delta T ($\Delta T$)** | $2.0^\circ\text{C} - 8.0^\circ\text{C}$ | $0.5 - 1.9^\circ\text{C}$ or $8.1 - 10.0^\circ\text{C}$ | $< 0.5^\circ\text{C}$ or $> 10.0^\circ\text{C}$ | Off-target drift, chemical evaporation, stomatal burn |
| **Wind Speed ($v_{10m}$)** | $3.2 - 10.0\text{ km/h}$ | $10.1 - 15.0\text{ km/h}$ | $< 3.2\text{ km/h}$ (Inversion) or $> 15.0\text{ km/h}$ | Inversion suspension drift or mechanical drift |
| **Temperature ($T_{db}$)** | $15.0^\circ\text{C} - 30.0^\circ\text{C}$ | $30.1^\circ\text{C} - 32.0^\circ\text{C}$ | $> 32.0^\circ\text{C}$ or $< 10.0^\circ\text{C}$ | Stomatal closure, active ingredient volatilization |
| **Rain Probability (4h)** | $< 15\%$ | $15\% - 35\%$ | $> 35\%$ or Rain $> 1\text{mm}$ | Wash-off before absorption (loss of rainfastness) |

#### Operational Decision Logic:
```typescript
export type SprayingWindowQuality = 'EXCELLENT' | 'FAVORABLE' | 'CAUTION' | 'PROHIBITIVE';

export interface SprayingAssessment {
  quality: SprayingWindowQuality;
  deltaT: number;
  dryBulbTemp: number;
  wetBulbTemp: number;
  dewPoint: number;
  windSpeedKmH: number;
  rainProbability: number;
  reasons: string[];
  recommendedNozzleAction: string;
}

export function evaluateSprayingWindow(
  temp: number,
  rh: number,
  windKmH: number,
  pop: number
): SprayingAssessment {
  const twb = calculateWetBulbStull(temp, rh);
  const deltaT = Math.round((temp - twb) * 10) / 10;
  const dewPoint = calculateDewPoint(temp, rh);
  const reasons: string[] = [];

  let quality: SprayingWindowQuality = 'EXCELLENT';

  // 1. Evaluate Delta T
  if (deltaT > 10.0) {
    quality = 'PROHIBITIVE';
    reasons.push(`Delta T crítico (${deltaT}°C > 10°C): Altíssima taxa de evaporação e perda por deriva.`);
  } else if (deltaT > 8.0) {
    if (quality !== 'PROHIBITIVE') quality = 'CAUTION';
    reasons.push(`Delta T elevado (${deltaT}°C): Exige gotas grossas/médias e adjuvante antideriva.`);
  } else if (deltaT < 2.0) {
    if (quality !== 'PROHIBITIVE') quality = 'CAUTION';
    reasons.push(`Delta T muito baixo (${deltaT}°C < 2°C): Umidade excessiva favorece escorrimento e orvalho.`);
  }

  // 2. Evaluate Wind Speed & Thermal Inversion
  if (windKmH > 15.0) {
    quality = 'PROHIBITIVE';
    reasons.push(`Vento excessivo (${windKmH} km/h > 15 km/h): Risco severo de deriva física para áreas vizinhas.`);
  } else if (windKmH > 10.0) {
    if (quality !== 'PROHIBITIVE') quality = 'CAUTION';
    reasons.push(`Vento moderado (${windKmH} km/h): Reduzir altura de barra e monitorar bordaduras.`);
  } else if (windKmH < 3.2) {
    if (quality !== 'PROHIBITIVE') quality = 'CAUTION';
    reasons.push(`Vento calmo (< 3.2 km/h): Possível inversão térmica. Risco de gotas em suspensão.`);
  }

  // 3. Evaluate Temperature
  if (temp > 32.0) {
    quality = 'PROHIBITIVE';
    reasons.push(`Temperatura excessiva (${temp}°C > 32°C): Fechamento estomático e rápida volatilização.`);
  } else if (temp > 30.0 && quality === 'EXCELLENT') {
    quality = 'FAVORABLE';
  }

  // 4. Evaluate Rain Risk
  if (pop > 40) {
    quality = 'PROHIBITIVE';
    reasons.push(`Probabilidade de chuva alta (${pop}%): Risco iminente de lavagem do ingrediente ativo.`);
  } else if (pop > 20) {
    if (quality !== 'PROHIBITIVE') quality = 'CAUTION';
    reasons.push(`Probabilidade de chuva moderada (${pop}%): Verificar tempo de secagem (rainfastness).`);
  }

  let recommendedNozzleAction = 'Ponta jato plano padrão (gotas médias 250-350 µm).';
  if (quality === 'CAUTION' && deltaT > 8.0) {
    recommendedNozzleAction = 'Substituir por pontas de indução de ar (gotas grossas/muito grossas 400-500 µm) + óleo vegetal/adjuvante.';
  } else if (quality === 'PROHIBITIVE') {
    recommendedNozzleAction = 'Interromper operação imediatamente até estabilização atmosférica.';
  }

  return {
    quality,
    deltaT,
    dryBulbTemp: temp,
    wetBulbTemp: Math.round(twb * 10) / 10,
    dewPoint: Math.round(dewPoint * 10) / 10,
    windSpeedKmH: windKmH,
    rainProbability: pop,
    reasons: reasons.length ? reasons : ['Condições meteorológicas ideais para aplicação.'],
    recommendedNozzleAction
  };
}
```

---

### 2.4 Livestock Bioclimatic Comfort: Temperature-Humidity Index (THI / ITU)

Thermal stress drastically affects bovine metabolism, suppressing Dry Matter Intake (DMI / CMS), reducing daily weight gain (GMD), impairing reproduction rates, and inducing heat exhaustion.

#### Thom (1959) Formulation for Cattle
$$\text{THI} = (0.8 \times T_{db}) + \left[\frac{\text{RH}}{100} \times (T_{db} - 14.4)\right] + 46.4$$

#### Breed & Biome Calibration
- **Zebu / Nelore (*Bos indicus*)**: Adapted to tropical climates. Sweating rate higher, skin pigmented.
  - Comfort: $\text{THI} < 74$
  - Mild Alert: $74 \le \text{THI} < 79$ (Slight reduction in grazing activity during peak sun)
  - Moderate Stress: $79 \le \text{THI} < 84$ (Seeking shade, water consumption $+30\%$)
  - Severe / Emergency: $\text{THI} \ge 84$ (Panting, severe drop in GMD, risk of heat stroke)
- **Taurine / European (*Bos taurus* - Angus, Hereford, Holandês)**:
  - Comfort: $\text{THI} < 70$
  - Mild Alert: $70 \le \text{THI} < 75$
  - Moderate Stress: $75 \le \text{THI} < 79$ (DMI drop $-15\%$, milk drop $-2.5\text{ kg/dia}$)
  - Severe / Emergency: $\text{THI} \ge 79$ (Intense panting, drooling, open-mouth respiration)

#### Prescriptive Interventions Generated:
1. **Mild Stress**: "Assegurar disponibilidade de água fresca com vazão mínima de $5\text{ L/min}$ por bebedouro."
2. **Moderate Stress**: "Disponibilizar piquetes com sombreamento natural ou artificial (mínimo $4\text{ m}^2/\text{cabeça}$). Evitar manejo no curral entre 10h e 16h."
3. **Severe Emergency**: "Suspender vacinações e transportes rodoviários. Ligar aspersores/ventilação em áreas de confinamento e pré-ordenha."

---

### 2.5 Pasture Disease & Fungal Vulnerability Index

Cerrado and tropical pasture ecosystems are vulnerable to *cigarrinha-das-pastagens* (*Deois flavopicta*, *Notozulia entreriana*) and foliar blight (*Bipolaris incurvata* / *Rhizoctonia solani* in *Brachiaria brizantha* cv. Marandu).

#### Telemetry-Driven Fungal Index Model:
The system computes an accumulated risk score $R_{\text{fungal}} \in [0, 100]$ based on consecutive hours of:
- High Relative Humidity ($\text{RH} > 80\%$)
- Favorable Temperature window ($22^\circ\text{C} \le T \le 28^\circ\text{C}$)
- Cumulative precipitation $> 20\text{mm}$ in trailing 72 hours.

$$R_{\text{fungal}} = \min\left(100, \; \sum_{h=1}^{72} w(T_h, \text{RH}_h) + \text{PrecipBonus}\right)$$

---

## 3. Zootechnical & Herd Growth Engine

The Zootechnical Engine computes biological growth trajectories, evaluates pasture stocking density, models slaughter timeline readiness, and tracks operational cost per unit of gain ($R\$/@$).

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                       ZOOTECHNICAL PREDICTIVE SUITE                         │
│                                                                             │
│   [ Weighing Samples ] ──► [ GMD Trajectory ] ──► [ Projected Abate Date ]  │
│   [ Pasture Area ]     ──► [ Stocking UA/ha ] ──► [ Overgrazing Alert ]     │
│   [ Financial Costs ]  ──► [ Cost per @ Gain] ──► [ Economic Margin / @ ]   │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 3.1 Daily Average Weight Gain (GMD - Ganho Médio Diário)

#### Continuous GMD Formula
For an animal $i$ with consecutive weighing records $(t_1, W_1)$ and $(t_2, W_2)$:
$$\text{GMD}_i = \frac{W_{2} - W_{1}}{t_2 - t_1} \quad [\text{kg/dia}]$$

#### Cohort / Lot Aggregation
For a management lot of $N$ animals in a defined date interval:
$$\overline{\text{GMD}}_{\text{lot}} = \frac{1}{N} \sum_{i=1}^N \text{GMD}_i$$

#### Brazilian Benchmark Baselines (Empirical Calibration)
The engine benchmarks lot performance against Brazilian nutritional benchmarks:

| Production System & Season | Low GMD (Alarm) | Standard Baseline | Superior (Target) |
|---|---|---|---|
| **Pasto Extensivo (Seca - Maio/Set)** | $< 0.050\text{ kg/dia}$ (Perda de peso) | $0.150 - 0.250\text{ kg/dia}$ | $> 0.350\text{ kg/dia}$ (com Mineral Proteinado) |
| **Pasto Águas (Out/Abr)** | $< 0.400\text{ kg/dia}$ | $0.550 - 0.700\text{ kg/dia}$ | $> 0.850\text{ kg/dia}$ (Proteinado de Águas) |
| **Semi-Confinamento / TIP** | $< 0.750\text{ kg/dia}$ | $0.900 - 1.100\text{ kg/dia}$ | $> 1.250\text{ kg/dia}$ |
| **Confinamento Total (Grão Inteiro/Silagem)** | $< 1.200\text{ kg/dia}$ | $1.400 - 1.650\text{ kg/dia}$ | $> 1.800\text{ kg/dia}$ |

---

### 3.2 Pasture Stocking Rate & Carrying Capacity (Taxa de Lotação & UA/ha)

#### Animal Unit Standard (UA)
In Brazilian zootechnics, $1 \text{ UA}$ is standardized as a live animal weighing $450\text{ kg}$.

For each individual animal $i$ of weight $W_i$:
$$\text{UA}_i = \frac{W_i}{450\text{ kg}}$$

For a farm with total active pasture area $A_{\text{pasture}}$ (in hectares) and an active herd of $N$ animals:
$$\text{Total UA} = \sum_{i=1}^N \left(\frac{W_i}{450}\right)$$
$$\text{Taxa de Lotação (TL)} = \frac{\text{Total UA}}{A_{\text{pasture}}} \quad [\text{UA/ha}]$$

#### Carrying Capacity & Degradation Risk Rules
- **Overstocking Warning**: If $\text{TL} > 2.0\text{ UA/ha}$ in dry season (sem irrigação/adubação intensiva), flag: *"Sobrecarga de pastagem detectada. Risco iminente de rapamento de pasto e degradação de solo."*
- **Underutilization Notice**: If $\text{TL} < 0.6\text{ UA/ha}$ in rainy season (*Águas*), flag: *"Sublotação de piquetes. Risco de sobra de forragem, envelhecimento e perda de valor proteico do capim."*

---

### 3.3 Slaughter Readiness & Carcass Yield Projection (Projeção de Ponto de Abate)

#### Brazilian Meatpacking Standard (@ Arroba)
$$1\text{ @ (Arroba)} = 15\text{ kg de carcaça resfriada}$$

Carcass Yield ($\text{RC}$) varies by sexual condition and genetics:
- Castrated Steers / Nelore Machos: $\text{RC} \approx 52\% - 55\%$
- Non-castrated Bulls (Boi Inteiro): $\text{RC} \approx 54\% - 57\%$
- Heifers / Vacas Descarte: $\text{RC} \approx 48\% - 51\%$

$$\text{Arrobas Atuais (@)} = \frac{W_{\text{current}} \times (\text{RC} / 100)}{15}$$

#### Predictive Days-to-Target Timeline
Given target slaughter weight $W_{\text{target}}$ (typically $510 - 540\text{ kg}$ for $18 - 20\text{ @}$) and projected or measured $\text{GMD}$:
$$\Delta W_{\text{required}} = \max\left(0, \; W_{\text{target}} - W_{\text{current}}\right)$$
$$\text{Days to Slaughter} = \left\lceil \frac{\Delta W_{\text{required}}}{\text{GMD}} \right\rceil$$
$$\text{Projected Slaughter Date} = \text{Current Date} + \text{Days to Slaughter}$$

```typescript
export interface SlaughterProjection {
  currentWeightKg: number;
  targetWeightKg: number;
  carcassYieldPct: number;
  currentArrobas: number;
  targetArrobas: number;
  dailyGainGmdKg: number;
  daysRemaining: number;
  projectedDate: string; // ISO date
  estimatedGrossRevenueBrl: number;
}

export function projectSlaughterReadiness(
  currentWeightKg: number,
  targetWeightKg: number = 520,
  gmdKg: number = 0.75,
  carcassYieldPct: number = 53.0,
  marketPricePerArrobaBrl: number = 240.0
): SlaughterProjection {
  const currentArrobas = (currentWeightKg * (carcassYieldPct / 100)) / 15.0;
  const targetArrobas = (targetWeightKg * (carcassYieldPct / 100)) / 15.0;
  const weightDelta = Math.max(0, targetWeightKg - currentWeightKg);
  const effectiveGmd = gmdKg > 0 ? gmdKg : 0.5; // fallback
  const daysRemaining = Math.ceil(weightDelta / effectiveGmd);

  const projectedDate = new Date();
  projectedDate.setDate(projectedDate.getDate() + daysRemaining);

  const estimatedGrossRevenueBrl = targetArrobas * marketPricePerArrobaBrl;

  return {
    currentWeightKg,
    targetWeightKg,
    carcassYieldPct,
    currentArrobas: Math.round(currentArrobas * 100) / 100,
    targetArrobas: Math.round(targetArrobas * 100) / 100,
    dailyGainGmdKg: effectiveGmd,
    daysRemaining,
    projectedDate: projectedDate.toISOString().split('T')[0],
    estimatedGrossRevenueBrl: Math.round(estimatedGrossRevenueBrl * 100) / 100
  };
}
```

---

### 3.4 Operational Cost per Arroba Produced ($\text{Custo por @ Produzida}$)

To provide genuine financial intelligence, the engine connects the financial ledger expenses with biological gain:
$$\text{Total Produced Arrobas in Period } (\Delta @) = \frac{\sum_{i=1}^N \left(W_{i,\text{end}} - W_{i,\text{start}}\right) \times (\text{RC} / 100)}{15}$$
$$\text{Cost per @ Produced (BRL)} = \frac{\text{Direct & Overhead Expenses in Period (Categories 1-14, 21, 25)}}{\Delta @}$$

---

## 4. Fiscal & Financial Ingestion Intelligence

The Financial Ingestion Engine automatically processes incoming agricultural invoices (NF-e XML and PDF), extracting structured line items, inferring the correct agricultural chart of accounts category, and verifying fiscal consistency.

### 4.1 Brazilian Rural Chart of Accounts (27 Categories)
The OLHO platform organizes rural expenses into 27 standard financial categories:
- **1.0** Adubos e Corretivos (Calcário, Gesso, NPK, Ureia)
- **2.0** Combustíveis e Lubrificantes (Diesel S10, Gasolina, Óleo Hidráulico)
- **3.0** Defensivos Agrícolas (Herbicidas, Inseticidas, Fungicidas, Adjuvantes)
- **4.0** Sementes e Mudas (Brachiaria, Panicum, Soja, Milho)
- **5.0** Nutrição Animal (Sal Mineral, Sal Proteinado, Ração, Farelo de Soja)
- **6.0** Medicamentos e Vacinas Veterinárias (Aftosa, Ivermectina, Antibióticos)
- **7.0** Manutenção de Máquinas e Equipamentos (Peças de Trator, Filtros, Solda)
- **8.0** Manutenção de Benfeitorias e Cercas (Arame Liso, Mourões, Lascas, Porteiras)
- **9.0** Energia Elétrica (Enel, Equatorial, Energisa)
- **10.0** Mão de Obra e Encargos (Salários, Diárias, FGTS, INSS Rural)
- **11.0** Serviços Terceirizados (Gradagem, Plantio Terceirizado, Freteiros)
- **12.0** Fretes e Carretos (Transporte de Gado, Frete de Grãos)
- **13.0** Impostos e Taxas Rurais (ITR, CCIR, FUNRURAL)
- **14.0** Arrendamentos e Aluguéis de Pasto
- **15.0** Aquisição de Bovinos / Reposição (Bezerros, Novilhas, Touros PO)
- **16.0** Máquinas e Equipamentos - CAPEX (Tratores, Pulverizadores, Plantadeiras)
- **17.0** Construções e Benfeitorias - CAPEX (Currais, Galpões, Açudes)
- **18.0** Despesas Administrativas (Contabilidade, Material de Escritório)
- **19.0** Despesas Financeiras e Juros (Custeio Pronaf/Pronamp, IOF)
- **20.0** Seguros Rurais (Seguro Safra, Seguro Rebanho)
- **21.0** Consultoria Técnica e Agronômica (Veterinário, Agrônomo)
- **22.0** Comunicação e Internet (Starlink, Telefonia Rural)
- **23.0** Embalagens e Sacarias (Sacos de Ráfia, Big Bags)
- **24.0** Armazenagem e Silagem (Lonas para Silo, Inoculantes)
- **25.0** Análise de Solo e Folha (Laboratório de Fertilidade)
- **26.0** Outras Despesas Operacionais
- **27.0** Receitas Operacionais / Venda de Gado e Grãos

---

### 4.2 Deterministic NCM / CFOP Fiscal Mapping

NF-e XML files contain standard fiscal codes that provide high-confidence classification:

```
┌─────────────────┐       ┌─────────────────┐       ┌─────────────────┐
│   NCM 8 Digits  ├──────►│   CFOP 4 Digits ├──────►│ Category Match  │
│  (ex: 31052000) │       │   (ex: 1101)    │       │   (Cat 1.0)     │
└─────────────────┘       └─────────────────┘       └─────────────────┘
```

#### Deterministic NCM Classification Rules:
| NCM Prefix | Product Family Description | Target Category Code & Name |
|---|---|---|
| `3101`, `3102`, `3103`, `3104`, `3105` | Fertilizantes Minerais e Químicos (NPK, Ureia, Superfosfato) | `1.0` Adubos e Corretivos |
| `2522`, `2528`, `2520` | Calcário Agrícola, Gesso Agrícola | `1.0` Adubos e Corretivos |
| `2710.19.21`, `2710.19.9` | Óleo Diesel S10 / S500, Óleos Lubrificantes | `2.0` Combustíveis e Lubrificantes |
| `3808.91`, `3808.92`, `3808.93` | Inseticidas, Fungicidas, Herbicidas | `3.0` Defensivos Agrícolas |
| `1209.21`, `1209.25`, `1209.29` | Sementes Forrageiras (Braquiária, Colonião) | `4.0` Sementes e Mudas |
| `2309.90.10`, `2309.90.90` | Suplementos Minerais, Núcleos, Rações Bovinas | `5.0` Nutrição Animal |
| `3002.30`, `3004.90`, `3004.20` | Vacinas Veterinárias, Vermífugos, Antibióticos | `6.0` Medicamentos Veterinários |
| `8432`, `8433`, `8708`, `8483` | Peças para Tratores, Colheitadeiras, Rolamentos | `7.0` Manutenção de Máquinas |
| `7217.20.10`, `7313.00.00` | Arame Farpado, Arame Ovalado para Cercas | `8.0` Manutenção de Cercas |
| `0102.21`, `0102.29` | Bovinos Vivos (Machos, Fêmeas, Reprodutores) | `15.0` Aquisição de Bovinos (ou `27.0` se Saída) |
| `8701.91` a `8701.95` | Tratores Agrícolas | `16.0` Máquinas e Equipamentos (CAPEX) |

#### CFOP Context Disambiguation:
- `CFOP 1.xxx` / `2.xxx`: Entrada / Compra (Despesa / Imobilizado).
- `CFOP 5.xxx` / `6.xxx`: Saída / Faturamento (Classifica como Categoria `27.0 Receita Operacional`).
- `CFOP 1.551` / `2.551`: Compra de bem para ativo imobilizado (Categorias `16.0` ou `17.0`).

---

### 4.3 Fuzzy Tokenizer & Bayesian Keyword Classifier

For manual descriptions or invoices lacking valid NCMs, the engine executes a multi-tiered tokenization and confidence scoring algorithm.

```typescript
export interface CategorySuggestion {
  categoryId: string;
  categoryCode: string;
  categoryName: string;
  subitem: string;
  confidenceScore: number; // 0.0 to 1.0
  sourceRule: 'NCM_EXACT' | 'CFOP_RECEITA' | 'KEYWORD_TFIDF' | 'USER_OVERRIDE';
}

export const AGRICULTURAL_KEYWORD_DICTIONARY: Record<string, { catId: string; subitem: string; weight: number }[]> = {
  // Cat 1.0 Adubos
  'ureia': [{ catId: '1', subitem: 'Ureia', weight: 1.0 }],
  'npk': [{ catId: '1', subitem: 'NPK', weight: 1.0 }],
  'calcario': [{ catId: '1', subitem: 'Calcário', weight: 1.0 }],
  'gesso': [{ catId: '1', subitem: 'Gesso Agrícola', weight: 0.9 }],
  'superfosfato': [{ catId: '1', subitem: 'Fosfatagem', weight: 1.0 }],
  'cloreto de potassio': [{ catId: '1', subitem: 'NPK', weight: 1.0 }],

  // Cat 2.0 Combustíveis
  'diesel': [{ catId: '2', subitem: 'Diesel S10', weight: 1.0 }],
  'oleo hidraulico': [{ catId: '2', subitem: 'Lubrificantes', weight: 0.95 }],
  'graxa': [{ catId: '2', subitem: 'Graxa', weight: 0.9 }],
  'gasolina': [{ catId: '2', subitem: 'Gasolina', weight: 0.9 }],

  // Cat 3.0 Defensivos
  'glifosato': [{ catId: '3', subitem: 'Herbicida Pastagem', weight: 1.0 }],
  'roundup': [{ catId: '3', subitem: 'Herbicida Pastagem', weight: 1.0 }],
  'tordon': [{ catId: '3', subitem: 'Herbicida Pastagem', weight: 1.0 }],
  'herbicida': [{ catId: '3', subitem: 'Herbicida Pastagem', weight: 0.95 }],
  'fungicida': [{ catId: '3', subitem: 'Fungicida', weight: 0.95 }],
  'inseticida': [{ catId: '3', subitem: 'Inseticida', weight: 0.95 }],
  'adjuvante': [{ catId: '3', subitem: 'Adjuvantes', weight: 0.9 }],

  // Cat 5.0 Nutrição Animal
  'sal mineral': [{ catId: '5', subitem: 'Sal Mineral', weight: 1.0 }],
  'proteinado': [{ catId: '5', subitem: 'Sal Proteinado', weight: 1.0 }],
  'farelo de soja': [{ catId: '5', subitem: 'Farelos e Concentrados', weight: 1.0 }],
  'milho moido': [{ catId: '5', subitem: 'Grãos', weight: 0.95 }],
  'racao': [{ catId: '5', subitem: 'Ração Balanceada', weight: 0.9 }],
  'nucleo mineral': [{ catId: '5', subitem: 'Núcleo', weight: 0.95 }],

  // Cat 6.0 Veterinária
  'vacina': [{ catId: '6', subitem: 'Vacinas', weight: 0.95 }],
  'aftosa': [{ catId: '6', subitem: 'Vacina Febre Aftosa', weight: 1.0 }],
  'ivermectina': [{ catId: '6', subitem: 'Endectocidas / Vermífugos', weight: 1.0 }],
  'doramectina': [{ catId: '6', subitem: 'Endectocidas / Vermífugos', weight: 1.0 }],
  'antibiotico': [{ catId: '6', subitem: 'Antibióticos', weight: 0.95 }],
  'agulha': [{ catId: '6', subitem: 'Material Veterinário', weight: 0.85 }],
  'seringa': [{ catId: '6', subitem: 'Material Veterinário', weight: 0.85 }],

  // Cat 8.0 Cercas
  'arame': [{ catId: '8', subitem: 'Arame Liso/Farpado', weight: 0.95 }],
  'mourao': [{ catId: '8', subitem: 'Mourões de Eucalipto/Madeira', weight: 1.0 }],
  'lasca': [{ catId: '8', subitem: 'Lascas', weight: 1.0 }],
  'balancim': [{ catId: '8', subitem: 'Balancins', weight: 0.95 }],
  'esticador': [{ catId: '8', subitem: 'Catracas e Esticadores', weight: 0.9 }]
};
```

---

## 5. Offline-First Architecture & Edge Inference Strategies

### 5.1 Architecture Overview
The OLHO platform is purpose-built for intermittent or nonexistent rural connectivity (4G/5G dead zones, remote ranch locations, mobile use on horseback or in tractors).

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                       OFFLINE EDGE DATA SYNCHRONIZATION                     │
│                                                                             │
│   [ Client Actions ] ──► [ Local Memory / Store ] ──► [ IndexedDB Sync Log ]│
│                                                               │             │
│                                                      (When Online)          │
│                                                               ▼             │
│                                                   [ Supabase PostgreSQL ]   │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 5.2 Storage & Caching Topology

1. **Telemetry Store (`olho_climate_telemetry`)**:
   - Stores latest 7-day hourly and daily forecast payload per farm coordinates.
   - Cache TTL: $3\text{ hours}$.
   - Offline behavior: If offline, uses the last cached telemetry with a visual badge: `📡 Dados climáticos em cache (obtidos há X horas)`.

2. **Animal Sample Cache (`olho_animal_samples`)**:
   - Retains full weighing histories, birth dates, and breeding logs.
   - Enables offline GMD calculation and slaughter projection without roundtrips to Supabase.

3. **Classification Feedback Store (`olho_classifier_overrides`)**:
   - Stores user corrections when a suggested category is changed.
   - Boosts local keyword weights in client storage for farm-specific vocabulary (e.g., specific regional brand names).

### 5.3 Battery & CPU Budget
- Inferences (Delta T, THI, GMD, Tokenization) are designed as pure linear mathematical transformations executing in $< 2\text{ ms}$.
- Zero heavy machine-learning runtimes (e.g., ONNX, TensorFlow.js) are loaded into the browser thread, ensuring full compatibility with low-end Android mobile devices used by field staff.

---

## 6. Integration Contract & UI/UX Visual Specification

### 6.1 Prescriptive Visual Components

The AI & Agricultural Intelligence architecture defines four first-class UI visual components:

#### 1. The Spraying Window Banner (`#clima-janela-pulverizacao`)
```html
<div class="agro-alert-card agro-alert-excellent">
  <div class="agro-alert-header">
    <span class="agro-badge badge-success">JANELA IDEAL DE PULVERIZAÇÃO</span>
    <span class="agro-metric-pill">Delta T: <strong>4.8°C</strong></span>
  </div>
  <p class="agro-alert-body">
    Condições ideais de temperatura (24°C), umidade (62%) e vento (6 km/h). 
    Recomendada aplicação com gotas médias (300 µm).
  </p>
</div>
```

#### 2. The Bovine Bioclimatic Gauge (`#reb-estresse-termico`)
- **Metric**: THI score ($0 - 100$).
- **Visuals**: Arc progress gauge with color segments:
  - Green ($< 72$): Conforto Térmico
  - Yellow ($72 - 78$): Alerta Leve
  - Orange ($79 - 84$): Estresse Moderado (Exige Sombreamento)
  - Red ($> 84$): Emergência Térmica

#### 3. Herd Growth Velocity Card (`#kpi-gmd-rebanho`)
- **Display**: $\overline{\text{GMD}} = +0.820\text{ kg/dia}$.
- **Comparative**: $\Delta$ vs Previous Period ($+12\%$) and vs Regional Target ($+0.120\text{ kg/dia}$).

#### 4. Intelligent Category Suggestion Badge (`#nf-sugestao`)
- Appears seamlessly below description input with 1-click accept shortcut (`Tab` or `Click`):
  `💡 Sugestão Inteligente: [1.0 Adubos e Corretivos ▾ Ureia] (Confiança: 98% — Regra NCM 31021000) [Aceitar ↵]`

---

## 7. Verification, Validation & Integrity Guarantees

### 7.1 Mathematical & Agronomic Test Specifications

The architecture mandates unit and property-based automated tests covering the following edge scenarios:

1. **Psychrometric Limits**:
   - $T_{db} = 35^\circ\text{C}, \text{RH} = 10\% \implies \Delta T \approx 14.5^\circ\text{C}$ (Prohibitive / Extreme Evaporation).
   - $T_{db} = 20^\circ\text{C}, \text{RH} = 95\% \implies \Delta T \approx 0.6^\circ\text{C}$ (Caution / High Humidity).
   - $T_{db} = 25^\circ\text{C}, \text{RH} = 60\% \implies \Delta T \approx 4.8^\circ\text{C}$ (Optimal / Excellent Window).
2. **Zootechnical Calculations**:
   - Zero or negative time delta handling ($\Delta t \le 0$) without `NaN` or `Infinity`.
   - Weight loss calculation (negative GMD) alerting management correctly.
   - Multi-animal UA summation with fractional weights.
3. **Fiscal Tokenizer**:
   - Uppercase/lowercase normalization and accented Portuguese handling (`Uréia` vs `ureia`).
   - Suffix/prefix stripping on product descriptions.
   - Zero crash on empty, null, or malformed XML inputs.

---

## 8. Architectural Governance & Roadmap

### Milestone Allocations
- **Phase 2A (Current)**: Architecture & Mathematical Foundations established (`AI_INTELLIGENCE_ARCHITECTURE.md`).
- **Phase 2B (Modular Refactor)**: Implementation of `src/intelligence/agroClimate.js`, `src/intelligence/zootechnics.js`, and `src/intelligence/fiscalClassifier.js`.
- **Phase 3 (UX & Polish)**: UI component integration with AAA Design System tokens (`--color-success`, `--color-warning`, `--color-danger`).
- **Phase 5 (Dynamic QA)**: Comprehensive end-to-end verification of telemetry calculation across all 27 Brazilian Federative Units.
