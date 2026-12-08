(() => {
  const STORAGE_KEY = "ecosmart.calculator.v1";
  const inputIds = ["electricityBill", "monthlyWater", "householdMembers", "ledBulbs", "electricHabitRate", "perBulbRate", "waterSavingsRate", "waterTariff"];
  const defaults = { electricityBill: 6000, monthlyWater: 15000, householdMembers: 3, ledBulbs: 6, electricHabitRate: 6, perBulbRate: 0.5, waterSavingsRate: 15, waterTariff: 0.02 };

  function readPreferences() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      return { ...defaults, ...(saved && typeof saved === "object" ? saved : {}) };
    } catch {
      return defaults;
    }
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function numberFrom(id, fallback, min = 0, max = 1_000_000) {
    const input = document.getElementById(id);
    const raw = Number(input?.value);
    const value = Number.isFinite(raw) ? clamp(raw, min, max) : fallback;
    if (input && value !== raw) input.value = String(value);
    return value;
  }

  function money(value) {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Math.max(0, value));
  }

  function calculate() {
    const bill = numberFrom("electricityBill", defaults.electricityBill);
    const water = numberFrom("monthlyWater", defaults.monthlyWater, 0, 10_000_000);
    const people = numberFrom("householdMembers", defaults.householdMembers, 1, 30);
    const leds = numberFrom("ledBulbs", defaults.ledBulbs, 0, 60);
    const behaviorRate = numberFrom("electricHabitRate", defaults.electricHabitRate, 0, 15) / 100;
    const perBulbRate = numberFrom("perBulbRate", defaults.perBulbRate, 0, 3) / 100;
    const waterRate = numberFrom("waterSavingsRate", defaults.waterSavingsRate, 0, 50) / 100;
    const tariff = numberFrom("waterTariff", defaults.waterTariff, 0, 10);

    const remainingBulbs = Math.max(0, 12 - Math.min(12, leds));
    const estimatedElectricRate = Math.min(.3, behaviorRate + remainingBulbs * perBulbRate);
    const estimatedElectricSavings = bill * estimatedElectricRate;
    const estimatedWaterSavings = water * waterRate;
    const estimatedWaterCost = estimatedWaterSavings * tariff;
    const totalMonthlySavings = estimatedElectricSavings + estimatedWaterCost;

    const byId = (id) => document.getElementById(id);
    if (byId("electricSavings")) byId("electricSavings").innerHTML = `${money(estimatedElectricSavings)} <small>/ month</small>`;
    if (byId("waterSavings")) byId("waterSavings").innerHTML = `${Math.round(estimatedWaterSavings).toLocaleString("en-IN")} <small>liters / month</small>`;
    if (byId("totalSavings")) byId("totalSavings").innerHTML = `${money(totalMonthlySavings)} <small>/ month</small>`;
    const tip = byId("calculatorTip");
    if (tip) {
      const bulbTip = remainingBulbs > 0 ? `You entered ${leds} LED bulbs. If suitable, replacing up to ${remainingBulbs} remaining bulbs with LEDs is one option.` : "You entered 12 or more LED bulbs; focus next on switching off idle devices and choosing efficient settings.";
      const waterPerPerson = Math.round(water / people / 30);
      tip.querySelector("span").textContent = `${bulbTip} At your inputs, water use is about ${waterPerPerson.toLocaleString("en-IN")} liters per person per day (a simple monthly average).`;
    }
    try {
      const preferences = Object.fromEntries(inputIds.map((id) => [id, byId(id)?.value ?? defaults[id]]));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
    } catch {
      // The calculator continues to work if the browser blocks local storage.
    }
  }

  function init() {
    const saved = readPreferences();
    for (const id of inputIds) {
      const input = document.getElementById(id);
      if (!input) continue;
      const value = Number(saved[id]);
      if (Number.isFinite(value)) input.value = String(value);
      input.addEventListener("input", calculate);
      input.addEventListener("change", calculate);
    }
    calculate();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
