  document.addEventListener('DOMContentLoaded', function() {
    const GOOGLE_SHEET_URL = "https://script.google.com/a/macros/onyxxmediagroup.com/s/AKfycbyNGmZXf2hMX-sfRBfg9pdNhwYz7qE3aMEM-QeOObqucUWoiRTPDcuKdgzHOZp42rmK/exec";
    const form = document.getElementById('contactForm');
    if (!form) return;

    const statusBox = document.getElementById('formStatus');
    function showStatus(kind, html) {
      statusBox.className = 'form-status form-status--' + kind;
      statusBox.innerHTML = html;
      statusBox.hidden = false;
      statusBox.focus();
    }
    function esc(v) { return String(v).replace(/[&<>"']/g, function(c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

    form.addEventListener('submit', async function(e) {
      e.preventDefault();
      const submitBtn = form.querySelector('.form-submit');
      const originalText = submitBtn.innerHTML;
      submitBtn.textContent = "Sending...";
      submitBtn.disabled = true;
      statusBox.hidden = true;

      const data = {
        name: form.querySelector('[name="name"]')?.value || "",
        phone: form.querySelector('[name="phone"]')?.value || "",
        email: form.querySelector('[name="email"]')?.value || "",
        service: "",
        message: form.querySelector('[name="message"]')?.value || ""
      };

      // Record-only copy to the Batch Marketing desk, which also emails the shop.
      // The desk answers with CORS, so the page can tell whether it arrived (website audit Nov 2026, K4).
      // Capped at 6 s and run alongside the Google Sheet, so it never slows or breaks the form.
      const desk = fetch("https://batch-marketing.vercel.app/api/hooks/lead?k=H4HjYDlf8O_ddIoz", {
        method: "POST",
        keepalive: true,
        headers: { "Content-Type": "text/plain" },
        signal: AbortSignal.timeout ? AbortSignal.timeout(6000) : undefined,
        body: JSON.stringify({
          name: data.name, phone: data.phone, email: data.email, message: data.message,
          form: "contact", page_slug: location.pathname, _page: location.origin + location.pathname,
          // how they found the site (first + latest visit source); the desk classifies it
          _attr: window.bgAttr ? window.bgAttr() : ""
        })
      }).then(function(r) { return r.ok; }).catch(function() { return false; });

      const sheet = fetch(GOOGLE_SHEET_URL, {
        method: "POST",
        body: JSON.stringify(data),
        mode: "no-cors"
      }).then(function() { return true; }).catch(function() { return false; });

      const [deskOk, sheetOk] = await Promise.all([desk, sheet]);
      submitBtn.innerHTML = originalText;
      submitBtn.disabled = false;

      if (deskOk || sheetOk) {
        fetch("https://batch-marketing.vercel.app/api/hooks/form?k=H4HjYDlf8O_ddIoz", { method: "POST", mode: "no-cors", keepalive: true }).catch(() => {});
        showStatus('ok',
          '<strong>Thanks, ' + esc(data.name.split(' ')[0] || 'we got it') + '. Your message was sent to the shop.</strong>' +
          '<p>We usually reply within a few hours during business hours (Mon–Fri 8am–6pm, Sat 8am–5pm, Eastern Time), ' +
          'by email to ' + esc(data.email) + (data.phone ? ' or by phone at ' + esc(data.phone) : '') + '.</p>' +
          '<p>Need us sooner? Call <a href="tel:9732793737">(973) 279-3737</a>.</p>');
        form.reset();
      } else {
        showStatus('error',
          '<strong>Your message did not go through.</strong>' +
          '<p>What you typed is still in the form, so you can try again. Or reach us directly: call ' +
          '<a href="tel:9732793737">(973) 279-3737</a> or email <a href="mailto:sales@madisonavenuetiresandwheels.com">sales@madisonavenuetiresandwheels.com</a>.</p>');
      }
    });
  });
  
