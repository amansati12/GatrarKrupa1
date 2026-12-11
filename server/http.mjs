export const legacyRedirects = [
  ["/index.html", "/"],
  ["/G_About.html", "/about-us"], ["/G_About", "/about-us"], ["/G_Aboutus.html", "/about-us"],
  ["/G_Cars.html", "/taxis"], ["/G_Cars", "/taxis"],
  ["/G_Contact.html", "/contact-us"], ["/G_Contact", "/contact-us"], ["/G_G_Contact", "/contact-us"],
  ["/G_Services.html", "/services"], ["/G_Services", "/services"],
];

export const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];
