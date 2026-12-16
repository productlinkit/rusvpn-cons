/* =====================================================================
   RusVPN checkout + tracking config
   Fill these in, then redeploy. Nothing else needs to change.
   ===================================================================== */
window.RUSVPN = {

  /* Stripe Payment Links, one per plan (Stripe Dashboard → Payment Links).
     In each link, under "After payment" → "Don't show confirmation page",
     set the redirect URL to (replace the domain, keep the plan matching the link):

       https://YOUR-DOMAIN/thank-you.html?plan=week&session_id={CHECKOUT_SESSION_ID}
       https://YOUR-DOMAIN/thank-you.html?plan=month&session_id={CHECKOUT_SESSION_ID}
       https://YOUR-DOMAIN/thank-you.html?plan=year&session_id={CHECKOUT_SESSION_ID}
       https://YOUR-DOMAIN/thank-you.html?plan=trial&session_id={CHECKOUT_SESSION_ID}

     The trial link should be a subscription with a 7-day free trial.
     Leave a link empty ("") to run that plan in demo mode (no real payment). */
  stripeLinks: {
    week:  "",   // e.g. "https://buy.stripe.com/xxxxxxxx"
    month: "",
    year:  "",
    trial: ""
  },

  /* Tracking. Leave empty to skip loading that tag. */
  gtmId: "",        // Google Tag Manager, e.g. "GTM-XXXXXXX"
  ga4Id: "",        // only if you use GA4 without GTM, e.g. "G-XXXXXXXXXX"
  metaPixelId: "",  // Meta (Facebook) Pixel, e.g. "123456789012345"

  currency: "USD",
  plans: {
    week:  {name: "Week pass",  price: 2.99,  days: 7},
    month: {name: "1 Month",    price: 7.99,  days: 30},
    year:  {name: "1 Year",     price: 39.99, days: 365},
    trial: {name: "Free trial", price: 0,     days: 7}
  }
};

/* ---------- tag loader + one track() for every destination ---------- */
(function () {
  const C = window.RUSVPN;
  window.dataLayer = window.dataLayer || [];

  if (C.gtmId) {
    dataLayer.push({"gtm.start": Date.now(), event: "gtm.js"});
    const s = document.createElement("script");
    s.async = true; s.src = "https://www.googletagmanager.com/gtm.js?id=" + C.gtmId;
    document.head.appendChild(s);
  }
  if (C.ga4Id && !C.gtmId) {
    window.gtag = function () { dataLayer.push(arguments); };
    gtag("js", new Date()); gtag("config", C.ga4Id);
    const s = document.createElement("script");
    s.async = true; s.src = "https://www.googletagmanager.com/gtag/js?id=" + C.ga4Id;
    document.head.appendChild(s);
  }
  if (C.metaPixelId) {
    !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
    n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
    n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
    t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
    document,'script','https://connect.facebook.net/en_US/fbevents.js');
    fbq("init", C.metaPixelId); fbq("track", "PageView");
  }

  const META = {begin_checkout: "InitiateCheckout", purchase: "Purchase", start_trial: "StartTrial"};

  /* event: begin_checkout | purchase | start_trial */
  C.track = function (event, plan, txId) {
    const p = C.plans[plan]; if (!p) return;
    const item = {item_id: plan, item_name: p.name, price: p.price, quantity: 1};
    const ecommerce = {currency: C.currency, value: p.price, items: [item]};
    if (txId) ecommerce.transaction_id = txId;

    dataLayer.push({ecommerce: null});                       // GTM: clear the previous ecommerce object
    dataLayer.push({event: event, plan: plan, ecommerce: ecommerce});
    if (window.gtag && C.ga4Id && !C.gtmId) gtag("event", event, ecommerce);
    if (window.fbq && C.metaPixelId) {
      const data = {value: p.price, currency: C.currency, content_ids: [plan], content_name: p.name, content_type: "product"};
      if (event === "start_trial") data.predicted_ltv = C.plans.month.price;
      fbq("track", META[event], data, txId ? {eventID: txId} : undefined);
    }
  };
})();
