(function () {
  var $ = function (id) { return document.getElementById(id); };
  var PRICE = 27, MAX = 10, qty = 1;

  // الكشاف: عتمة ثم ضو، والزر يعيد التجربة
  var lamp = $('lamp'), tryBtn = $('try');
  function light(on) { lamp.classList.toggle('on', on); tryBtn.setAttribute('aria-pressed', on); tryBtn.textContent = on ? 'طفّي الضو' : 'جرّب الحسّاس'; }
  var auto = setTimeout(function () { light(true); }, 1100);
  tryBtn.addEventListener('click', function () { clearTimeout(auto); light(!lamp.classList.contains('on')); });

  // شريط الطلب يبان بين الهيرو والفورم
  var seen = { hero: true, order: false };
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { seen[e.target.id] = e.isIntersecting; });
      $('bar').classList.toggle('show', !seen.hero && !seen.order);
    });
    io.observe($('hero')); io.observe($('order'));
  }

  function setQty(n) { qty = Math.min(MAX, Math.max(1, n)); $('qty').textContent = qty; $('total').textContent = '$' + qty * PRICE; $('minus').disabled = qty === 1; $('plus').disabled = qty === MAX; }
  $('minus').onclick = function () { setQty(qty - 1); };
  $('plus').onclick = function () { setQty(qty + 1); };
  setQty(1);

  // يرجع الرقم بصيغة +961 أو فارغ إذا غلط
  function phone(v) {
    v = v.replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 0x660; }).replace(/\D/g, '').replace(/^00/, '').replace(/^961/, '').replace(/^0/, '');
    return /^(3\d{6}|7\d{7}|81\d{6}|[14-9]\d{6})$/.test(v) ? '+961' + v : '';
  }
  var rules = {
    name: function (v) { return v.length >= 3 ? '' : 'اكتب اسمك الكامل.'; },
    phone: function (v) { return phone(v) ? '' : 'اكتب رقم لبناني صحيح، مثل 70123456.'; },
    region: function (v) { return v ? '' : 'اختار المحافظة.'; },
    address: function (v) { return v.length >= 5 ? '' : 'اكتب البلدة والشارع والبناية.'; }
  };
  function check(k) {
    var m = rules[k]($(k).value.trim());
    $(k + '-e').textContent = m; $(k).setAttribute('aria-invalid', !!m); $(k).setAttribute('aria-describedby', k + '-e');
    return !m;
  }
  Object.keys(rules).forEach(function (k) { $(k).addEventListener('change', function () { check(k); }); });

  // نفس الرقم عند إعادة المحاولة، باش الطلب ما يتسجلش مرتين
  var orderId = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  var form = $('form');
  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    var bad = Object.keys(rules).filter(function (k) { return !check(k); });
    if (bad.length) { $(bad[0]).focus(); return; }
    var st = $('status'), b = $('send');
    st.textContent = '';
    if (!window.ORDER_ENDPOINT) { st.textContent = 'استقبال الطلبات مش مفعّل بعد. طلبك ما انبعت.'; return; }
    b.disabled = true; b.textContent = 'عم نبعت الطلب…';
    try {
      var r = await fetch(window.ORDER_ENDPOINT, { method: 'POST', body: JSON.stringify({
        id: orderId, name: $('name').value.trim(), phone: phone($('phone').value), region: $('region').value,
        address: $('address').value.trim(), qty: qty, website: form.website.value }) });
      var j = await r.json();
      if (!j.ok) throw new Error(j.error);
      form.hidden = true; form.style.display = 'none'; $('done').hidden = false; $('done').focus();
    } catch (x) {
      st.textContent = 'ما قدرنا نبعت الطلب. تأكّد من الإنترنت واكبس «أكّد الطلب» مرة تانية.';
      b.disabled = false; b.textContent = 'أكّد الطلب';
    }
  });
})();
