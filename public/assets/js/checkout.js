/* checkout.js — dynamic checkout & invoice
   ضع هذا الكود بعد jQuery و bootstrap
*/
(function(){
  const API_BASE = "http://72.60.45.156:5000/api";

  async function apiFetch(path, options = {}) {
    options = options || {};
    options.headers = options.headers || {};
    const token = localStorage.getItem('token');
    if (token) options.headers['Authorization'] = 'Bearer ' + token;
    if (options.body && !(options.body instanceof FormData)) {
      options.headers['Content-Type'] = 'application/json';
      options.body = JSON.stringify(options.body);
    }
    const res = await fetch(API_BASE + path, options);
    if (res.status === 401 || res.status === 403) {
      // إذا غير مسجّل، نرجعو null ونعمل fallback على localStorage
      return null;
    }
    if (!res.ok) {
      // رجّع null للتعامل الهادئ
      return null;
    }
    try { return await res.json(); } catch(e) { return null; }
  }

  // Formatting helper
  function money(n){
    return '€' + Number(n||0).toLocaleString('en-US', {minimumFractionDigits:2, maximumFractionDigits:2});
  }

  // عناصر الـ DOM اللي غنحتاجو
  function $(s){ return document.querySelector(s); }
  function $all(s){ return Array.from(document.querySelectorAll(s)); }

  // الحقول الإضافية
  const insuranceInput = $('#insuranceCost');
  const legalInput = $('#legalCost');
  const inspectionInput = $('#inspectionCost');
  const other1Input = $('#otherCost1');
  const other2Input = $('#otherCost2');
  const other1Desc = $('#otherDescription1');
  const other2Desc = $('#otherDescription2');

  // جدول الــ order في الصفحة
  const orderTbody = document.querySelector('#checkout table.table tbody');
  const tfootRows = document.querySelectorAll('#checkout table.table tfoot tr');
  // نعتمد الترتيب كما في HTML المرسل: 
  // 0 = Cart Subtotal, 1 = Shipping, 2 = Insurance, 3 = Legal, 4 = Inspection, 5 = Other1, 6 = Other2, 7 = ORDER TOTAL
  function setTfootValue(index, value){
    if(!tfootRows || !tfootRows[index]) return;
    const td = tfootRows[index].children[1];
    if(td) td.innerText = money(value);
  }
  function setOrderTotal(value){
    // last row في الـ tfoot ثابت كـ order total
    const last = tfootRows[tfootRows.length-1];
    if(last && last.querySelector('#orderTotal')) {
      $('#orderTotal').innerText = money(value);
    } else if (last) {
      last.children[1].innerText = money(value);
    }
  }

  // Invoice preview IDs (موجودين في HTML)
  function setInvoiceField(id, value){
    const el = document.getElementById(id);
    if(el) el.innerText = typeof value === 'number' ? money(value) : value;
  }

  // احسب subtotal من API أو من localStorage
  async function fetchCartSubtotalAndItems(){
    // حاول تجيب من السيرفر
    let data = await apiFetch('/cart');
    if (!data || !Array.isArray(data.items)) {
      // fallback: localStorage freshceryCart
      try {
        const saved = JSON.parse(localStorage.getItem('freshceryCart') || '[]');
        const items = (saved || []).map(it => ({
          title: it.title || it.name || 'Item',
          unit_price: Number(it.price || it.unit_price || 0),
          quantity: Number(it.quantity || 1)
        }));
        return { items, subtotal: items.reduce((s,i)=> s + (i.unit_price * i.quantity), 0) };
      } catch(e) {
        return { items: [], subtotal: 0 };
      }
    }
    // normalize API items
    const items = (data.items || []).map(it => ({
      title: it.title || it.name || it.product_title || 'Item',
      unit_price: Number(it.unit_price || it.price || 0),
      quantity: Number(it.quantity || 1)
    }));
    const subtotal = items.reduce((s,i)=> s + (i.unit_price * i.quantity), 0);
    return { items, subtotal };
  }

  // عرض العناصر في الجدول
  function renderOrderItems(items){
    if(!orderTbody) return;
    orderTbody.innerHTML = '';
    if(!items || items.length === 0){
      orderTbody.innerHTML = '<tr><td colspan="2" class="text-center">Your cart is empty</td></tr>';
      return;
    }
    items.forEach(it=>{
      const tr = document.createElement('tr');
      const td1 = document.createElement('td');
      td1.innerText = `${it.title} x ${it.quantity} Tons`;
      const td2 = document.createElement('td');
      td2.className = 'text-right';
      td2.innerText = money(it.unit_price * it.quantity);
      tr.appendChild(td1);
      tr.appendChild(td2);
      orderTbody.appendChild(tr);
    });
  }

  // تحديث كل الـ UI للقيم
  function updateOrderSummaryUI(subtotal){
    // shpping
    const shipping = $('input[name="shippingMethod"]:checked') && $('input[name="shippingMethod"]:checked').value === 'ocean' ? 2500 : 8500;
    const insurance = parseFloat(insuranceInput.value || 0) || 0;
    const legal = parseFloat(legalInput.value || 0) || 0;
    const inspection = parseFloat(inspectionInput.value || 0) || 0;
    const other1 = parseFloat(other1Input.value || 0) || 0;
    const other2 = parseFloat(other2Input.value || 0) || 0;

    // تحديث الـ tfoot (نفس ترتيب الـ HTML المرسَل)
    setTfootValue(0, subtotal); // cart subtotal
    setTfootValue(1, shipping); // shipping
    setTfootValue(2, insurance);
    setTfootValue(3, legal);
    setTfootValue(4, inspection);
    setTfootValue(5, other1);
    setTfootValue(6, other2);

    const total = subtotal + shipping + insurance + legal + inspection + other1 + other2;
    setOrderTotal(total);

    // Update invoice preview fields too (IDs موجودين)
    setInvoiceField('invoiceFreight', shipping);
    setInvoiceField('invoiceInsurance', insurance);
    setInvoiceField('invoiceLegal', legal);
    setInvoiceField('invoiceInspection', inspection);
    setInvoiceField('invoiceOther1', other1);
    setInvoiceField('invoiceOther2', other2);
    setInvoiceField('invoiceTotal', total);
    // Also update small summary in top cart dropdown if exists
    const cartTotalEl = document.getElementById('cartTotalPage');
    if(cartTotalEl) cartTotalEl.innerText = money(total);
    const cartTotalBadge = document.getElementById('cartTotal');
    if(cartTotalBadge) cartTotalBadge.innerText = money(subtotal);
  }

  // init: جلب السلة وتهيئة الواجهه والتربط بالأحداث
  async function initCheckout(){
    const { items, subtotal } = await fetchCartSubtotalAndItems();
    renderOrderItems(items);
    // set initial subtotal and update UI
    updateOrderSummaryUI(subtotal);

    // تهيئة تسمية other وصفها
    function syncOtherLabels(){
      const o1 = other1Desc.value && other1Desc.value.trim() ? other1Desc.value.trim() : 'Other';
      const o2 = other2Desc.value && other2Desc.value.trim() ? other2Desc.value.trim() : 'Other';
      const o1label = document.getElementById('other1DisplayLabel');
      const o2label = document.getElementById('other2DisplayLabel');
      const invO1 = document.getElementById('invoiceOther1Label');
      const invO2 = document.getElementById('invoiceOther2Label');
      if(o1label) o1label.innerText = o1;
      if(o2label) o2label.innerText = o2;
      if(invO1) invO1.innerText = o1;
      if(invO2) invO2.innerText = o2;
    }
    syncOtherLabels();

    // Events: أي تغيير يعيد الحساب
    $all('input[name="shippingMethod"]').forEach(el => el.addEventListener('change', ()=> updateOrderSummaryUI(subtotal)));
    [insuranceInput, legalInput, inspectionInput, other1Input, other2Input].forEach(el=>{
      if(el) el.addEventListener('input', ()=> updateOrderSummaryUI(subtotal));
    });
    [other1Desc, other2Desc].forEach(el=>{
      if(el) el.addEventListener('input', ()=> { syncOtherLabels(); updateOrderSummaryUI(subtotal); });
    });

    // زر Generate Invoice — سيملأ preview (مع التحقق البسيط)
    $('#generateInvoice').addEventListener('click', function(e){
      e.preventDefault();
      // قم باستدعاء نفس validateForm الموجود لديك أو تنفيذ نسخة سريعة:
      let valid = true;
      // إظهار رسائل خطأ سريعة
      $all('.error-message').forEach(el => el.style.display = 'none');
      const requiredIds = ['firstName','lastName','companyName','address','city','country','postcode','email','phone'];
      requiredIds.forEach(id => {
        const el = document.getElementById(id);
        if(el && String(el.value || '').trim() === ''){
          const err = document.getElementById(id + 'Error');
          if(err) err.style.display = 'block';
          valid = false;
        }
      });
      // email simple
      const email = $('#email').value || '';
      const re = /^(([^<>()\[\]\\.,;:\s@"]+(\.[^<>()\[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/;
      if(!re.test(email)){ $('#emailError').style.display = 'block'; valid = false; }
      if(!$('#termsAgree').checked){ $('#termsError').style.display = 'block'; valid = false; }

      if(!valid) {
        // scroll to first error
        const firstErr = document.querySelector('.error-message[style*="block"], .error-message[style*="display: block"]');
        if(firstErr) firstErr.scrollIntoView({behavior:'smooth', block:'center'});
        return;
      }

      // Fill invoice header data
      const today = new Date();
      const validationDate = new Date(); validationDate.setDate(today.getDate() + 30);
      $('#invoiceDate').innerText = formatDate(today);
      $('#validationDate').innerText = formatDate(validationDate);
      $('#invoiceNumber').innerText = 'INV-' + today.getFullYear() + '-' + Math.floor(1000 + Math.random()*9000);
      $('#customerId').innerText = 'CUST-' + Math.floor(10000 + Math.random()*90000);

      // customer details
      const cust = [
        ($('#firstName').value || '') + ' ' + ($('#lastName').value || ''),
        ($('#companyName').value || ''),
        ($('#address').value || ''),
        ($('#city').value || '') + ', ' + ($('#postcode').value || ''),
        ($('#country').value || ''),
        'Phone: ' + ($('#phone').value || ''),
        'Email: ' + ($('#email').value || '')
      ].join('<br>');
      $('#customerDetails').innerHTML = cust;

      // freight type & payment method
      $('#freightType').innerText = $('input[name="shippingMethod"]:checked').value === 'ocean' ? 'Ocean' : 'Air';
      const pm = $('input[name="paymentMethod"]:checked') ? $('input[name="paymentMethod"]:checked').value : 'bank-transfer';
      $('#paymentTerms').innerText = pm === 'bank-transfer' ? 'Bank Transfer' : (pm === 'letter-credit' ? 'Letter of Credit' : 'Credit Card');

      // discharge port based on country (simple mapping)
      const countryVal = ($('#country').value || '').toLowerCase();
      let dischargePort = 'Rotterdam';
      if(countryVal.includes('france')) dischargePort = 'Marseille';
      else if(countryVal.includes('spain')) dischargePort = 'Barcelona';
      else if(countryVal.includes('italy')) dischargePort = 'Genoa';
      else if(countryVal.includes('germany')) dischargePort = 'Hamburg';
      else if(countryVal.includes('uk') || countryVal.includes('united kingdom')) dischargePort = 'Felixstowe';
      $('#dischargePort').innerText = dischargePort;

      // signatory
      $('#signatoryName').innerText = ($('#firstName').value || '') + ' ' + ($('#lastName').value || '');
      $('#signatoryCompany').innerText = $('#companyName').value || '';

      // Update invoice totals again (use the same logic as updateOrderSummaryUI)
      // compute current subtotal again (in case cart changed)
      fetchCartSubtotalAndItems().then(({subtotal})=>{
        updateOrderSummaryUI(subtotal);
        // show invoice preview
        $('#invoicePreview').style.display = 'block';
        // scroll
        window.scrollTo({ top: $('#invoicePreview').offsetTop - 100 || 0, behavior: 'smooth' });
      });
    });

    // Download & print (download left as placeholder)
    $('#downloadInvoice').addEventListener('click', function(){
      alert('سيتم توليد PDF هنا — يمكنك ربط مكتبة مثل jsPDF أو html2pdf لتصدير الـ pro forma كـ PDF.');
    });
    $('#printInvoice').addEventListener('click', function(){ window.print(); });

    // helper formatDate
    function formatDate(date){
      const months = ['January','February','March','April','May','June','July','August','September','October','November','December'];
      return months[date.getMonth()] + ' ' + date.getDate() + ', ' + date.getFullYear();
    }
  }

  // run init on DOM ready
  if(document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', initCheckout);
  } else initCheckout();

})();