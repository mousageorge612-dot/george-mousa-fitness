(function(){
  const form = document.getElementById("gmCalculatorForm");
  if(!form) return;

  const get = id => document.getElementById(id);
  const gender = get("calcGender");
  const age = get("calcAge");
  const height = get("calcHeight");
  const weight = get("calcWeight");
  const activity = get("calcActivity");
  const goal = get("calcGoal");
  const error = get("gmCalcError");
  const empty = get("gmCalcEmpty");
  const output = get("gmCalcOutput");

  function round10(n){
    return Math.round(n / 10) * 10;
  }

  function bmiCategory(v){
    if(v < 18.5) return "أقل من النطاق الطبيعي";
    if(v < 25) return "ضمن النطاق الطبيعي";
    if(v < 30) return "أعلى من النطاق الطبيعي";
    return "مرتفع";
  }

  function goalMeta(value){
    if(value === "lose") return { factor:0.85, label:"خسارة الدهون", protein:2.0 };
    if(value === "gain") return { factor:1.10, label:"زيادة الكتلة", protein:1.8 };
    return { factor:1.00, label:"الثبات", protein:1.8 };
  }

  form.addEventListener("submit", function(e){
    e.preventDefault();

    const g = gender.value;
    const a = Number(age.value);
    const h = Number(height.value);
    const w = Number(weight.value);
    const act = Number(activity.value);
    const goalValue = goal.value;

    const valid =
      (g === "male" || g === "female") &&
      Number.isFinite(a) && a >= 18 && a <= 80 &&
      Number.isFinite(h) && h >= 130 && h <= 230 &&
      Number.isFinite(w) && w >= 35 && w <= 250 &&
      Number.isFinite(act) && act >= 1.2 && act <= 1.725 &&
      ["lose","maintain","gain"].includes(goalValue);

    if(!valid){
      error.textContent = "أدخل جميع البيانات بشكل صحيح قبل الحساب.";
      error.style.display = "block";
      return;
    }

    error.style.display = "none";

    // Mifflin-St Jeor equation for adults.
    const bmr = (10 * w) + (6.25 * h) - (5 * a) + (g === "male" ? 5 : -161);
    const maintenance = bmr * act;

    const meta = goalMeta(goalValue);
    const target = maintenance * meta.factor;

    // Macro starting point for a general fitness estimate.
    const protein = w * meta.protein;
    const fat = w * 0.8;
    const remainingCalories = target - (protein * 4) - (fat * 9);
    const carbs = Math.max(0, remainingCalories / 4);

    const bmi = w / Math.pow(h / 100, 2);

    get("resultTargetCalories").textContent = round10(target).toLocaleString("en-US");
    get("resultGoalLabel").textContent = meta.label;
    get("resultBmr").textContent = Math.round(bmr).toLocaleString("en-US");
    get("resultMaintenance").textContent = round10(maintenance).toLocaleString("en-US");
    get("resultBmi").textContent = bmi.toFixed(1);
    get("resultBmiCategory").textContent = bmiCategory(bmi);
    get("resultProtein").textContent = `${Math.round(protein)} g`;
    get("resultCarbs").textContent = `${Math.round(carbs)} g`;
    get("resultFat").textContent = `${Math.round(fat)} g`;

    const targetExplanation =
      goalValue === "lose"
        ? "تم استخدام عجز تقريبي 15% كنقطة بداية."
        : goalValue === "gain"
          ? "تم استخدام فائض تقريبي 10% كنقطة بداية."
          : "سعرات الهدف مساوية تقريباً لسعرات الثبات.";

    get("gmResultNote").textContent =
      `${targetExplanation} الأرقام تقديرية وقد تحتاج للتعديل حسب الوزن، الأداء، الجوع، والنشاط الفعلي خلال الأسابيع التالية.`;

    empty.style.display = "none";
    output.hidden = false;

    if(window.innerWidth <= 720){
      output.scrollIntoView({behavior:"smooth", block:"start"});
    }
  });
})();
