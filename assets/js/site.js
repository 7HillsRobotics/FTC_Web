const CONTENT = {
  async get(file) {
    try {
      const response = await fetch(`/content/${file}.json`, { cache: "no-store" });
      if (!response.ok) throw new Error(`Could not load ${file}`);
      return await response.json();
    } catch (error) {
      console.error(error);
      return null;
    }
  },
  escape(value = "") {
    return String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  },
  image(src, alt = "") {
    if (!src) return `<div class="media-placeholder" role="img" aria-label="${this.escape(alt || "Image coming soon")}">IMAGE COMING SOON</div>`;
    return `<img src="${this.escape(src)}" alt="${this.escape(alt)}" loading="lazy">`;
  },
  initNav() {
    const button = document.querySelector(".menu-toggle");
    const links = document.querySelector(".nav-links");
    if (button && links) button.addEventListener("click", () => {
      const open = links.classList.toggle("open");
      button.setAttribute("aria-expanded", String(open));
    });
    const current = location.pathname.split("/").pop() || "index.html";
    document.querySelectorAll(".nav-links a").forEach(a => {
      if (a.getAttribute("href") === current) a.setAttribute("aria-current", "page");
    });
    document.querySelectorAll("[data-year]").forEach(el => el.textContent = new Date().getFullYear());
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add("is-visible"); observer.unobserve(entry.target); }
    }), { threshold: .08 });
    document.querySelectorAll(".reveal").forEach(el => observer.observe(el));
  },
  renderStats(items = []) {
    return items.map(item => `<div class="stat reveal"><strong>${this.escape(item.value)}</strong><span>${this.escape(item.label)}</span></div>`).join("");
  },
  renderTeams(items = []) {
    return items.map(team => `<article class="card reveal">
      <div class="media">${this.image(team.image, `${team.name} team`)}</div>
      <div class="card-body"><div class="card-eyebrow">FTC TEAM #${this.escape(team.number)}</div>
      <h3>${this.escape(team.name)}</h3><p>${this.escape(team.description)}</p>
      <a class="text-link" href="${this.escape(team.link || "contact.html")}">${this.escape(team.linkLabel || "LEARN MORE")} ↗</a></div>
    </article>`).join("");
  },
  renderRobots(items = []) {
    return items.map(robot => `<article class="robot-card reveal"><div class="media">${this.image(robot.image, `${robot.name} robot`)}</div><div><h3>${this.escape(robot.name)}</h3><p>${this.escape(robot.description)}</p></div></article>`).join("");
  },
  async home() {
    const data = await this.get("site"); if (!data) return;
    const set = (id, value, html = false) => { const el = document.getElementById(id); if (el) html ? el.innerHTML = value || "" : el.textContent = value || ""; };
    set("hero-eyebrow", data.heroEyebrow); set("hero-title", data.heroTitle, true); set("hero-description", data.heroDescription);
    set("hero-primary", data.heroPrimaryLabel); const p = document.getElementById("hero-primary"); if(p) p.href=data.heroPrimaryLink || "#teams";
    set("hero-secondary", data.heroSecondaryLabel); const s = document.getElementById("hero-secondary"); if(s) s.href=data.heroSecondaryLink || "gallery.html";
    set("about-eyebrow", data.aboutEyebrow); set("about-title", data.aboutTitle, true); set("about-text", data.aboutText);
    set("stats", this.renderStats(data.stats), true);
    set("teams-eyebrow", data.teamsEyebrow); set("teams-title", data.teamsTitle, true); set("teams-cards", this.renderTeams(data.teams), true);
    set("robots-eyebrow", data.robotsEyebrow); set("robots-title", data.robotsTitle, true); set("robots-description", data.robotsDescription); set("robots-cards", this.renderRobots(data.robots), true);
    set("feature-eyebrow", data.featureEyebrow); set("feature-title", data.featureTitle); set("feature-text", data.featureText);
    set("feature-button", data.featureButton); const f = document.getElementById("feature-link"); if(f) f.href=data.featureLink || "outreach.html";
    this.observeNew();
  },
  async gallery() {
    const data = await this.get("gallery"); const root = document.getElementById("gallery-items");
    if (!data || !root) return;
    const intro = document.getElementById("gallery-intro"); if (intro) intro.textContent = data.intro || "";
    if (!data.items?.length) { root.innerHTML = `<div class="empty-state"><strong>Our gallery is growing.</strong>Photos from builds, events, and competitions will appear here.</div>`; return; }
    root.innerHTML = data.items.map(item => `<article class="gallery-item reveal"><div class="media">${this.image(item.image, item.title)}</div><div class="gallery-caption"><h3>${this.escape(item.title)}</h3><p>${this.escape(item.caption || "")}</p></div></article>`).join("");
    this.observeNew();
  },
  async blog() {
    const data = await this.get("blog"); const root = document.getElementById("blog-posts");
    if (!data || !root) return;
    const intro = document.getElementById("blog-intro"); if (intro) intro.textContent = data.intro || "";
    const posts = (data.posts || []).filter(p => p.published !== false).sort((a,b) => new Date(b.date || 0)-new Date(a.date || 0));
    if (!posts.length) { root.innerHTML = `<div class="empty-state"><strong>Stories are on the way.</strong>News, competition recaps, and program updates will be published here.</div>`; return; }
    root.innerHTML = posts.map((post,i) => `<article class="card post-card reveal"><div class="media">${this.image(post.image, post.title)}</div><div class="card-body"><div class="post-date">${this.escape(post.date || "")}</div><h2>${this.escape(post.title)}</h2><p>${this.escape(post.summary || "")}</p><button class="text-link read-post" data-post="${i}" type="button">READ STORY ↗</button></div></article>`).join("");
    root.querySelectorAll(".read-post").forEach(btn => btn.addEventListener("click", () => this.showPost(posts[Number(btn.dataset.post)])));
    this.observeNew();
  },
  showPost(post) {
    const modal = document.getElementById("post-modal"); if (!modal) return;
    document.getElementById("modal-title").textContent = post.title || "";
    document.getElementById("modal-date").textContent = post.date || "";
    document.getElementById("modal-image").innerHTML = post.image ? this.image(post.image, post.title) : "";
    // CMS content is plain text with paragraphs/newlines, deliberately not interpreted as HTML.
    document.getElementById("modal-body").innerHTML = String(post.body || "").split(/\n{2,}/).map(p => `<p>${this.escape(p).replace(/\n/g,"<br>")}</p>`).join("");
    modal.hidden = false; document.body.style.overflow = "hidden";
    modal.querySelector(".modal-close").focus();
  },
  async outreach() {
    const data = await this.get("outreach"); const root = document.getElementById("outreach-items");
    if (!data || !root) return;
    const intro = document.getElementById("outreach-intro"); if (intro) intro.textContent = data.intro || "";
    root.innerHTML = (data.initiatives || []).map(item => `<article class="card reveal"><div class="media">${this.image(item.image,item.title)}</div><div class="card-body"><h3>${this.escape(item.title)}</h3><p>${this.escape(item.description)}</p></div></article>`).join("");
    const social = document.getElementById("social-link");
    if (social && data.socialUrl) { social.href=data.socialUrl; social.hidden=false; social.textContent=data.socialLabel || "Follow us"; }
    this.observeNew();
  },
  observeNew() {
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add("is-visible"); observer.unobserve(entry.target); }
    }), {threshold:.06});
    document.querySelectorAll(".reveal:not(.is-visible)").forEach(el => observer.observe(el));
  }
};
document.addEventListener("DOMContentLoaded", () => {
  CONTENT.initNav();
  const page = document.body.dataset.page;
  if (page === "home") CONTENT.home();
  if (page === "gallery") CONTENT.gallery();
  if (page === "blog") CONTENT.blog();
  if (page === "outreach") CONTENT.outreach();
  const modal = document.getElementById("post-modal");
  if (modal) {
    const close = () => { modal.hidden=true; document.body.style.overflow=""; };
    modal.querySelectorAll(".modal-close").forEach(el => el.addEventListener("click", close));
    modal.addEventListener("click", e => { if(e.target === modal) close(); });
    document.addEventListener("keydown", e => { if(e.key === "Escape" && !modal.hidden) close(); });
  }
});
