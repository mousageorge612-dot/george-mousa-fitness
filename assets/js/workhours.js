/* Work/study hours: "from" and "to" use the same tap-chip time picker, written into hidden work_hours */
(function(){
  var hid = document.querySelector('input[name="work_hours"]');
  var sels = document.querySelectorAll('select[data-work]');
  if(!hid || sels.length !== 2 || !window.GMTimeEnhance) return;
  sels.forEach(function(s){ GMTimeEnhance(s); });
  function sync(){ var a = sels[0].value, b = sels[1].value; hid.value = a && b ? "من " + a + " لـ " + b : a ? "من " + a : b ? "لـ " + b : ""; }
  sels.forEach(function(s){ s.addEventListener("change", sync); });
})();
