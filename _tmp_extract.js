const d = require("./app/data/prn-obligations.json");
const s = require("./app/lib/data/current-shape").submissions;
const typeMap = {};
s.forEach(function(sub) {
  if (typeMap[sub.orgId] === undefined) typeMap[sub.orgId] = sub.typeLabel || "unknown";
});

// Select 20 orgs: 10 compliance schemes + 10 direct producers
const selected = [
  // Compliance schemes
  "123456", "131415", "242526", "343536", "363738",
  "394041", "424344", "454647", "484950", "545556",
  // Large producers
  "101112", "141516", "171819", "212223", "272829",
  "373839", "414243", "444546", "505152", "535455"
];

const targets = d.recyclingTargets["2025"];

selected.forEach(function(id) {
  const org = d.obligations[id];
  if (!org) { console.log("MISSING:", id); return; }
  const mats = Object.keys(org.packagingPlacedOnMarket);
  const obligations = {};
  mats.forEach(function(m) {
    obligations[m] = Math.round(org.packagingPlacedOnMarket[m].totalTonnes * targets[m]);
  });
  console.log(id, typeMap[id], mats.length, "mats", JSON.stringify(obligations));
});
