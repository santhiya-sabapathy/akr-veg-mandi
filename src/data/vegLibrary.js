// The 50-item vegetable library from the original admin panel:
// [English, Tamil, look, category]
export const VEG_LIB = [
  ["Tomato","தக்காளி","tomato","daily"],
  ["Onion","வெங்காயம்","onion","root"],
  ["Potato","உருளைக்கிழங்கு","potato","root"],
  ["Carrot","கேரட்","carrot","root"],
  ["Brinjal","கத்தரிக்காய்","brinjal","daily"],
  ["Broccoli","ப்ரோக்கோலி","broccoli","leafy"],
  ["Bell Pepper","குடமிளகாய்","pepper","daily"],
  ["Lady's Finger","வெண்டைக்காய்","okra","daily"],
  ["Cabbage","முட்டைக்கோஸ்","cabbage","leafy"],
  ["Green Beans","பீன்ஸ்","beans","daily"],
  ["Drumstick","முருங்கைக்காய்","beans","daily"],
  ["Green Chilli","பச்சை மிளகாய்","okra","daily"],
  ["Ginger","இஞ்சி","potato","root"],
  ["Garlic","பூண்டு","onion","root"],
  ["Lemon","எலுமிச்சை","pepper","fruits"],
  ["Curry Leaves","கறிவேப்பிலை","broccoli","leafy"],
  ["Coriander Leaves","கொத்தமல்லி","broccoli","leafy"],
  ["Mint Leaves","புதினா","broccoli","leafy"],
  ["Raw Banana","வாழைக்காய்","beans","fruits"],
  ["Pumpkin","பூசணிக்காய்","pepper","daily"],
  ["Ash Gourd","சாம்பல் பூசணி","cabbage","daily"],
  ["Bottle Gourd","சுரைக்காய்","cabbage","daily"],
  ["Ridge Gourd","பீர்க்கங்காய்","okra","daily"],
  ["Snake Gourd","புடலங்காய்","beans","daily"],
  ["Bitter Gourd","பாகற்காய்","okra","daily"],
  ["Sweet Potato","சர்க்கரைவள்ளி கிழங்கு","potato","root"],
  ["Tapioca","மரவள்ளி கிழங்கு","potato","root"],
  ["Yam","சேனை கிழங்கு","potato","root"],
  ["Beetroot","பீட்ரூட்","onion","root"],
  ["Radish","முள்ளங்கி","carrot","root"],
  ["Cauliflower","காலிஃபிளவர்","broccoli","leafy"],
  ["Cucumber","வெள்ளரிக்காய்","okra","daily"],
  ["Corn","மக்காச்சோளம்","pepper","daily"],
  ["Green Peas","பச்சை பட்டாணி","beans","daily"],
  ["Cluster Beans","கொத்தவரங்காய்","beans","daily"],
  ["Broad Beans","அவரைக்காய்","beans","daily"],
  ["Ivy Gourd","கோவைக்காய்","okra","daily"],
  ["Spinach","பசலை கீரை","broccoli","leafy"],
  ["Banana Flower","வாழைப்பூ","brinjal","daily"],
  ["Coconut","தேங்காய்","potato","fruits"],
  ["Small Onion","சின்ன வெங்காயம்","onion","root"],
  ["Spring Onion","வெங்காய தாள்","beans","leafy"],
  ["Fenugreek Leaves","வெந்தய கீரை","broccoli","leafy"],
  ["Amaranth Leaves","முளை கீரை","broccoli","leafy"],
  ["Plantain Stem","வாழைத்தண்டு","beans","daily"],
  ["Colocasia","சேப்பங்கிழங்கு","potato","root"],
  ["Turnip","டர்னிப்","carrot","root"],
  ["Zucchini","சீமை சுரைக்காய்","okra","daily"],
  ["Mushroom","காளான்","potato","daily"],
  ["Raw Mango","மாங்காய்","pepper","fruits"],
];

export function libFind(name) {
  const q = String(name || "").trim().toLowerCase();
  return VEG_LIB.find((x) => x[0].toLowerCase() === q || x[1] === q);
}

/** Categories for a product: set in admin, else looked up by name, else "daily". */
export const catsOf = (v) => (Array.isArray(v.cats) && v.cats.length ? v.cats : [libFind(v.en)?.[3] || "daily"]);
