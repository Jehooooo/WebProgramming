const splash = document.getElementById("splash");
const pageShell = document.getElementById("pageShell");

if (splash && pageShell) {
    setTimeout(() => {
        const finishReveal = () => {
            splash.classList.add("hidden");
            pageShell.classList.remove("hidden");
            pageShell.classList.add("is-entered");
            if (typeof syncScrollUi === "function") syncScrollUi();
            if (window.location.hash) {
                const target = document.querySelector(window.location.hash);
                if (target) target.scrollIntoView();
            }
        };

        splash.classList.add("is-leaving");
        setTimeout(finishReveal, 420);
    }, 800);
}

const colorSchemeMeta = document.querySelector('meta[name="color-scheme"]');
const themeToggle = document.getElementById("themeToggle");

function getStoredScheme() {
    try {
        const value = localStorage.getItem("theme") || localStorage.getItem("color-scheme");
        return value === "light" || value === "dark" ? value : null;
    } catch (e) {
        return null;
    }
}

function applyScheme(stored) {
    colorSchemeMeta.content = stored ?? "light";
}

if (themeToggle) {
    themeToggle.addEventListener("click", () => {
        const rendered = getStoredScheme() ?? "light";
        const target = rendered === "dark" ? "light" : "dark";

        try { localStorage.setItem("theme", target); } catch (e) { }
        applyScheme(target);
    });
}

window.addEventListener("storage", (e) => {
    if (e.key === "theme" || e.key === "color-scheme") {
        applyScheme(getStoredScheme());
    }
});

let supportsDisplayTransition;
function canTransitionDisplay() {
    if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
    if (!window.CSS?.supports?.("transition-behavior", "allow-discrete") || !document.body) {
        return false;
    }
    const probe = document.createElement("div");
    probe.style.cssText = "transition: display 1s allow-discrete !important; display: block;";
    document.body.appendChild(probe);
    getComputedStyle(probe).display;
    probe.style.display = "none";
    supportsDisplayTransition = getComputedStyle(probe).display === "block";
    probe.remove();
    return supportsDisplayTransition;
}

function supportsTopLayerExit() {
    return window.CSS?.supports?.("overlay", "auto") && canTransitionDisplay();
}

async function closeTopLayer(element) {
    if (!supportsTopLayerExit()) {
        element.setAttribute("data-closing", "");
        const animations = element.getAnimations({ subtree: true });
        if (animations.length > 0) {
            await Promise.race([
                Promise.allSettled(animations.map((a) => a.finished)),
                new Promise((r) => setTimeout(r, 600)),
            ]);
        }
        if (!element.hasAttribute("data-closing")) return;
        element.removeAttribute("data-closing");
    }
    element.close();
}

const myAppDialog = document.getElementById("myAppDialog");
const closeMyApp = document.getElementById("closeMyApp");
const modalScreens = document.querySelectorAll(".modal-screen");
const regForm = document.getElementById("regForm");
const regMsg = document.getElementById("regMsg");
const logForm = document.getElementById("logForm");
const logMsg = document.getElementById("logMsg");
const hello = document.getElementById("welcomeText");
const portalAlert = document.getElementById("alert");
const portalLoginBtn = document.getElementById("portalLoginBtn");

const getUsers = () => {
    try {
        const raw = localStorage.getItem("users");
        return JSON.parse(raw) ?? [];
    } catch (e) {
        return [];
    }
};

const showScreen = (id) => {
    modalScreens.forEach((s) => {
        s.classList.toggle("hidden", s.id !== id);
    });
};

let currentUser = null;

document.querySelectorAll("[data-open-myapp]").forEach((btn) => {
    btn.addEventListener("click", () => {
        if (!myAppDialog) return;
        myAppDialog.removeAttribute("data-closing");
        regMsg.textContent = "";
        logMsg.textContent = "";
        if (currentUser) {
            hello.textContent = `Welcome, ${currentUser.name}!`;
            showScreen("welcome");
        } else {
            showScreen(getUsers().length ? "login" : "register");
        }
        myAppDialog.showModal();
    });
});

if (closeMyApp && myAppDialog) {
    closeMyApp.addEventListener("click", () => closeTopLayer(myAppDialog));

    myAppDialog.addEventListener("cancel", (event) => {
        event.preventDefault();
        closeTopLayer(myAppDialog);
    });

    if (!("closedBy" in HTMLDialogElement.prototype)) {
        myAppDialog.addEventListener("click", (event) => {
            if (event.target !== myAppDialog) return;
            const rect = myAppDialog.getBoundingClientRect();
            const inside = (
                rect.top <= event.clientY &&
                event.clientY <= rect.top + rect.height &&
                rect.left <= event.clientX &&
                event.clientX <= rect.left + rect.width
            );
            if (!inside) {
                closeTopLayer(myAppDialog);
            }
        });
    }
}

document.addEventListener("click", (e) => {
    const id = e.target.id;
    if (id === "toLogin") {
        e.preventDefault();
        regMsg.textContent = "";
        showScreen("login");
    }
    if (id === "toRegister") {
        e.preventDefault();
        logMsg.textContent = "";
        showScreen("register");
    }
    if (id === "logout") {
        currentUser = null;
        if (portalAlert) portalAlert.textContent = "Welcome to Abra High School!";
        if (portalLoginBtn) portalLoginBtn.textContent = "Portal Login";
        logForm.reset();
        logMsg.textContent = "";
        showScreen("login");
    }
});

if (regForm) {
    regForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const f = regForm.elements;
        try {
            if (f.password.value.length < 8)
                throw new Error("Password too short");
            if (f.password.value !== f.confirm.value)
                throw new Error("Passwords do not match");

            const email = f.email.value.trim().toLowerCase();
            if (getUsers().some((u) => u.email === email))
                throw new Error("Email already used");

            const users = [...getUsers(), {
                name: f.name.value,
                email,
                password: f.password.value,
            }];
            localStorage.setItem("users", JSON.stringify(users));
            regMsg.textContent = "";
            regForm.reset();
            showScreen("login");
        } catch (error) {
            regMsg.textContent = error.message;
        }
    });
}

if (logForm) {
    logForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const f = logForm.elements;
        const mail = f.email.value.trim().toLowerCase();
        const user = getUsers().find((u) => u.email === mail);
        if (user?.password === f.password.value) {
            currentUser = user;
            logMsg.textContent = "";
            hello.textContent = `Welcome, ${user.name}!`;
            if (portalAlert) portalAlert.textContent = `Welcome, ${user.name}!`;
            if (portalLoginBtn) portalLoginBtn.textContent = user.name;
            showScreen("welcome");
        } else {
            logMsg.textContent = "Wrong email or password";
        }
    });
}

const noticeForm = document.getElementById("noticeForm");
const noticeStatus = document.getElementById("noticeStatus");
const bulletinFeed = document.getElementById("bulletinFeed");

if (noticeForm) {
    noticeForm.addEventListener("submit", function (e) {
        e.preventDefault();
        const title = document.getElementById("title").value.trim();
        const dept = document.getElementById("department").value;
        const msg = document.getElementById("msg").value.trim();

        const entry = document.createElement("p");
        entry.className = "is-new";
        const strong = document.createElement("strong");
        strong.textContent = `${title} (${dept}): `;
        entry.append(strong, document.createTextNode(msg));
        bulletinFeed.prepend(entry);

        noticeStatus.textContent = `Notice "${title}" published to Latest Bulletins!`;
        noticeStatus.classList.add("is-visible");
        this.reset();
    });
}

const contactForm = document.getElementById("contactForm");
const contactStatus = document.getElementById("contactStatus");

if (contactForm) {
    contactForm.addEventListener("submit", function (e) {
        e.preventDefault();
        const name = document.getElementById("full-name").value.trim();
        const office = document.getElementById("office").value;

        contactStatus.textContent = `Thank you, ${name}! Your inquiry for ${office} has been received.`;
        contactStatus.classList.add("is-visible");
        this.reset();
    });
}

const searchForm = document.getElementById("siteSearchForm");
const searchInput = document.getElementById("siteSearch");
const searchStatus = document.getElementById("searchStatus");
const searchableCards = document.querySelectorAll(".content-block");

function clearSearch() {
    searchableCards.forEach((card) => {
        card.classList.remove("hidden", "search-match");
    });
    if (searchStatus) {
        searchStatus.classList.remove("is-visible");
        searchStatus.textContent = "";
    }
}

function runSearch(scrollToFirst) {
    const query = searchInput.value.trim().toLowerCase();
    if (!query) {
        clearSearch();
        return;
    }

    let matches = [];
    searchableCards.forEach((card) => {
        const matched = card.textContent.toLowerCase().includes(query);
        card.classList.toggle("hidden", !matched);
        card.classList.toggle("search-match", matched);
        if (matched) matches.push(card);
    });

    if (searchStatus) {
        searchStatus.textContent = "";
        const label = document.createElement("span");
        label.textContent = matches.length
            ? `Found ${matches.length} section${matches.length === 1 ? "" : "s"} matching "${searchInput.value.trim()}".`
            : `No matching sections found for "${searchInput.value.trim()}".`;

        const clearBtn = document.createElement("button");
        clearBtn.type = "button";
        clearBtn.className = "search-clear-btn";
        clearBtn.textContent = "Clear";
        clearBtn.addEventListener("click", () => {
            searchInput.value = "";
            clearSearch();
            searchInput.focus();
        });

        searchStatus.append(label, clearBtn);
        searchStatus.classList.add("is-visible");
    }

    if (scrollToFirst && matches.length) {
        navigateToSection(matches[0], matches[0].id ? `#${matches[0].id}` : "");
    }
}

if (searchForm && searchInput) {
    searchForm.addEventListener("submit", (e) => {
        e.preventDefault();
        runSearch(true);
    });

    searchInput.addEventListener("input", () => {
        runSearch(false);
    });
}

const navBand = document.querySelector(".primary-nav-band");
const menuToggle = document.getElementById("menuToggle");
const primaryNavMenu = document.getElementById("primaryNavMenu");
const mobileActiveLabel = document.getElementById("mobileActiveLabel");
const primaryNavLinks = Array.from(document.querySelectorAll('.primary-nav a[href^="#"]'));
const scrollTopFab = document.getElementById("scrollTopFab");
const trackedTargets = primaryNavLinks
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);
const aboutMenuBtn = document.getElementById("aboutMenuBtn");
const aboutMenu = document.getElementById("aboutMenu");
const aboutDialog = document.getElementById("aboutDialog");
const closeAboutDialog = document.getElementById("closeAboutDialog");
const aboutTabs = Array.from(document.querySelectorAll("[data-about-tab]"));
const aboutPanels = Array.from(document.querySelectorAll("[data-about-panel]"));
const aboutDialogBody = aboutDialog ? aboutDialog.querySelector(".about-dialog-body") : null;
const hymnAudio = document.getElementById("hymnAudio");
const supportsPopoverApi = Object.hasOwn(HTMLElement.prototype, "popover");
const supportsAnchorArea = CSS.supports("position-area", "block-end");

function positionAboutMenuFallback() {
    if (supportsAnchorArea || !aboutMenuBtn || !aboutMenu) return;
    const rect = aboutMenuBtn.getBoundingClientRect();
    const menuRect = aboutMenu.getBoundingClientRect();
    const menuWidth = menuRect.width || 300;
    const menuHeight = menuRect.height || 240;
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - menuWidth - 8));
    let top = rect.bottom + 4;
    if (top + menuHeight > window.innerHeight - 8 && rect.top - menuHeight - 4 > 8) {
        top = rect.top - menuHeight - 4;
    }
    aboutMenu.style.left = `${left}px`;
    aboutMenu.style.top = `${top}px`;
}

function closeAboutMenu() {
    if (!aboutMenu) return;
    if (supportsPopoverApi) {
        if (aboutMenu.matches(":popover-open")) aboutMenu.hidePopover();
    } else {
        aboutMenu.classList.remove(":popover-open");
        if (aboutMenuBtn) aboutMenuBtn.classList.remove("is-open");
    }
}

if (aboutMenuBtn && aboutMenu) {
    const dropdownItems = Array.from(aboutMenu.querySelectorAll(".dropdown-item"));

    if (supportsPopoverApi) {
        aboutMenu.addEventListener("toggle", (event) => {
            const isOpen = event.newState === "open";
            aboutMenuBtn.classList.toggle("is-open", isOpen);
            if (isOpen) positionAboutMenuFallback();
        });
    } else {
        aboutMenuBtn.addEventListener("click", () => {
            const nextOpen = !aboutMenu.classList.contains(":popover-open");
            aboutMenu.classList.toggle(":popover-open", nextOpen);
            aboutMenuBtn.classList.toggle("is-open", nextOpen);
            if (nextOpen) positionAboutMenuFallback();
        });
        document.addEventListener("click", (event) => {
            if (!aboutMenu.contains(event.target) && !aboutMenuBtn.contains(event.target)) {
                closeAboutMenu();
            }
        });
        document.addEventListener("keydown", (event) => {
            if (event.key === "Escape") closeAboutMenu();
        });
    }

    window.addEventListener("resize", () => {
        if (aboutMenuBtn.classList.contains("is-open")) {
            positionAboutMenuFallback();
        }
    }, { passive: true });

    aboutMenuBtn.addEventListener("keydown", (event) => {
        if (event.key !== "ArrowDown") return;
        event.preventDefault();
        if (supportsPopoverApi) {
            if (!aboutMenu.matches(":popover-open")) aboutMenu.showPopover();
        } else {
            aboutMenu.classList.add(":popover-open");
            aboutMenuBtn.classList.add("is-open");
            positionAboutMenuFallback();
        }
        if (dropdownItems[0]) dropdownItems[0].focus();
    });

    aboutMenu.addEventListener("keydown", (event) => {
        if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
        const idx = dropdownItems.indexOf(document.activeElement);
        if (idx < 0) return;
        event.preventDefault();
        const nextIdx = event.key === "Home"
            ? 0
            : event.key === "End"
                ? dropdownItems.length - 1
                : (idx + (event.key === "ArrowUp" ? -1 : 1) + dropdownItems.length) % dropdownItems.length;
        dropdownItems[nextIdx].focus();
    });
}

function selectAboutTab(tabId) {
    aboutTabs.forEach((tab) => {
        const active = tab.dataset.aboutTab === tabId;
        tab.classList.toggle("is-active", active);
        tab.setAttribute("aria-selected", active ? "true" : "false");
        tab.tabIndex = active ? 0 : -1;
    });
    aboutPanels.forEach((panel) => {
        panel.classList.toggle("hidden", panel.dataset.aboutPanel !== tabId);
    });
    if (tabId !== "hymn" && hymnAudio && !hymnAudio.paused) {
        hymnAudio.pause();
    }
    if (aboutDialogBody) aboutDialogBody.scrollTop = 0;
}

document.querySelectorAll("[data-open-about]").forEach((btn) => {
    btn.addEventListener("click", () => {
        if (!aboutDialog) return;
        closeAboutMenu();
        setMobileMenuOpen(false);
        selectAboutTab(btn.dataset.openAbout || "vision-mission");
        aboutDialog.removeAttribute("data-closing");
        aboutDialog.showModal();
    });
});

aboutTabs.forEach((tab, index) => {
    tab.addEventListener("click", () => {
        selectAboutTab(tab.dataset.aboutTab);
    });

    tab.addEventListener("keydown", (event) => {
        if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
        event.preventDefault();
        const nextIdx = event.key === "Home"
            ? 0
            : event.key === "End"
                ? aboutTabs.length - 1
                : (index + (event.key === "ArrowLeft" ? -1 : 1) + aboutTabs.length) % aboutTabs.length;
        aboutTabs[nextIdx].focus();
        selectAboutTab(aboutTabs[nextIdx].dataset.aboutTab);
    });
});

if (closeAboutDialog && aboutDialog) {
    const stopHymnAudio = () => {
        if (hymnAudio && !hymnAudio.paused) hymnAudio.pause();
    };

    closeAboutDialog.addEventListener("click", () => {
        stopHymnAudio();
        closeTopLayer(aboutDialog);
    });

    aboutDialog.addEventListener("cancel", (event) => {
        event.preventDefault();
        stopHymnAudio();
        closeTopLayer(aboutDialog);
    });

    aboutDialog.addEventListener("close", stopHymnAudio);

    if (!("closedBy" in HTMLDialogElement.prototype)) {
        const isOutside = (event) => {
            const r = aboutDialog.getBoundingClientRect();
            return event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom;
        };
        let pressedOutside = false;
        aboutDialog.addEventListener("pointerdown", (event) => {
            pressedOutside = isOutside(event);
        });
        aboutDialog.addEventListener("pointerup", (event) => {
            if (pressedOutside && isOutside(event)) closeTopLayer(aboutDialog);
        });
    }
}

const scrollFlowIds = ["about", "news", "programs", "facilities", "campuses", "contact"];
const supportsScrollTimeline = CSS.supports("animation-timeline", "scroll()");

function setMobileMenuOpen(open) {
    if (!open) closeAboutMenu();
    if (!menuToggle || !primaryNavMenu) return;
    menuToggle.setAttribute("aria-expanded", open ? "true" : "false");
    primaryNavMenu.classList.toggle("is-open", open);
}

if (menuToggle && primaryNavMenu) {
    menuToggle.addEventListener("click", () => {
        const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
        setMobileMenuOpen(!isOpen);
    });

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && primaryNavMenu.classList.contains("is-open")) {
            setMobileMenuOpen(false);
            menuToggle.focus();
        }
    });

    document.addEventListener("click", (e) => {
        if (primaryNavMenu.classList.contains("is-open") && navBand && !navBand.contains(e.target)) {
            setMobileMenuOpen(false);
        }
    });

    window.addEventListener("resize", () => {
        if (window.innerWidth > 820 && primaryNavMenu.classList.contains("is-open")) {
            setMobileMenuOpen(false);
        }
    }, { passive: true });
}

let currentScrollId = 0;
let activeScrollRaf = 0;
let lockedNavId = null;
let lastScrollAnimEnd = 0;
let lastNavScrolled = false;
let lastFabVisible = false;
let currentActiveId = "";

function cancelActiveScroll() {
    if (activeScrollRaf) {
        cancelAnimationFrame(activeScrollRaf);
        activeScrollRaf = 0;
    }
    lockedNavId = null;
}

window.addEventListener("wheel", () => {
    lockedNavId = null;
    if (activeScrollRaf) {
        currentScrollId++;
        cancelActiveScroll();
    }
}, { passive: true });

window.addEventListener("touchstart", () => {
    lockedNavId = null;
    if (activeScrollRaf) {
        currentScrollId++;
        cancelActiveScroll();
    }
}, { passive: true });

function animateScrollTo(targetY, scrollId) {
    if (activeScrollRaf) {
        cancelAnimationFrame(activeScrollRaf);
        activeScrollRaf = 0;
    }

    const startY = window.scrollY;
    const distance = targetY - startY;
    if (Math.abs(distance) < 2) {
        lastScrollAnimEnd = performance.now();
        return Promise.resolve(true);
    }

    const duration = Math.min(760, Math.max(380, 300 + Math.abs(distance) * 0.28));
    const startTime = performance.now();

    return new Promise((resolve) => {
        const step = (now) => {
            if (scrollId !== currentScrollId) {
                activeScrollRaf = 0;
                resolve(false);
                return;
            }

            const elapsed = now - startTime;
            const progress = Math.min(1, elapsed / duration);
            const eased = progress < 0.5
                ? 4 * progress * progress * progress
                : 1 - Math.pow(-2 * progress + 2, 3) / 2;

            window.scrollTo({
                top: startY + distance * eased,
                behavior: "instant",
            });

            if (progress < 1) {
                activeScrollRaf = requestAnimationFrame(step);
            } else {
                activeScrollRaf = 0;
                lastScrollAnimEnd = performance.now();
                resolve(true);
            }
        };

        activeScrollRaf = requestAnimationFrame(step);
    });
}

function setActiveNavById(id) {
    if (!id || id === currentActiveId) return;
    currentActiveId = id;
    primaryNavLinks.forEach((link) => {
        const isActive = link.getAttribute("href") === `#${id}`;
        link.classList.toggle("is-active", isActive);
        link.setAttribute("aria-current", isActive ? "true" : "false");
        if (isActive && mobileActiveLabel) {
            mobileActiveLabel.textContent = link.textContent.trim();
        }
    });
}

function resolveScrollSpyId() {
    if (lockedNavId) return lockedNavId;

    const y = window.scrollY;
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    if (y <= 40) return "about";
    if (maxScroll > 0 && y >= maxScroll - 24) return "contact";

    const navOffset = (navBand ? navBand.offsetHeight : 48) + 90;
    let activeId = "about";

    for (const id of scrollFlowIds) {
        const el = document.getElementById(id);
        if (!el || el.classList.contains("hidden")) continue;
        if (el.getBoundingClientRect().top <= navOffset) {
            activeId = id;
        }
    }

    return activeId;
}

let scrollTickQueued = false;

function syncScrollUi() {
    scrollTickQueued = false;
    const y = window.scrollY;

    if (!supportsScrollTimeline) {
        const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        document.documentElement.style.setProperty("--scroll-progress", String(Math.min(1, Math.max(0, y / maxScroll))));
    }

    const navScrolled = y > 80;
    if (navScrolled !== lastNavScrolled) {
        lastNavScrolled = navScrolled;
        if (navBand) navBand.classList.toggle("is-scrolled", navScrolled);
    }

    const fabVisible = y > 260;
    if (fabVisible !== lastFabVisible) {
        lastFabVisible = fabVisible;
        if (scrollTopFab) scrollTopFab.classList.toggle("is-visible", fabVisible);
    }

    setActiveNavById(resolveScrollSpyId());
}

window.addEventListener("scroll", () => {
    if (lockedNavId && !activeScrollRaf && performance.now() - lastScrollAnimEnd > 160) {
        lockedNavId = null;
    }
    if (!scrollTickQueued) {
        scrollTickQueued = true;
        requestAnimationFrame(syncScrollUi);
    }
}, { passive: true });

function computeTargetY(target) {
    if (target.id === "about") return 0;
    const navHeight = navBand ? navBand.offsetHeight : 48;
    const rawTop = target.getBoundingClientRect().top + window.scrollY - navHeight - 14;
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    return Math.min(Math.max(0, rawTop), maxScroll);
}

async function navigateToSection(target, hash) {
    const scrollId = ++currentScrollId;
    setMobileMenuOpen(false);

    if (target.classList.contains("hidden") && searchInput) {
        searchInput.value = "";
        clearSearch();
    }

    const targetY = computeTargetY(target);

    trackedTargets.forEach((el) => el.classList.remove("is-arrived"));
    if (target.id) {
        lockedNavId = target.id;
        lastScrollAnimEnd = performance.now();
        setActiveNavById(target.id);
    }

    if (hash && window.location.hash !== hash) {
        history.pushState(null, "", hash);
    }

    const completed = await animateScrollTo(targetY, scrollId);
    if (!completed || scrollId !== currentScrollId) return;

    void target.offsetWidth;
    target.classList.add("is-arrived");
    setTimeout(() => {
        if (scrollId === currentScrollId) {
            target.classList.remove("is-arrived");
        }
    }, 950);

    target.focus({ preventScroll: true });
}

document.addEventListener("click", (e) => {
    const link = e.target.closest('a[href^="#"]');
    if (!link) return;
    const hash = link.getAttribute("href");
    if (!hash || hash === "#") return;

    const target = document.querySelector(hash);
    if (!target) return;

    e.preventDefault();
    navigateToSection(target, hash);
});

if (scrollTopFab) {
    scrollTopFab.addEventListener("click", () => {
        const topTarget = document.getElementById("about");
        if (topTarget) navigateToSection(topTarget, "#about");
    });
}

const slides = document.querySelectorAll(".hero-slideshow .slide-item");
const slideDots = document.querySelectorAll(".hero-slideshow .slide-dot");
const slidePrev = document.getElementById("slidePrev");
const slideNext = document.getElementById("slideNext");

if (slides.length > 1) {
    let slideIndex = 0;
    let slideTimer;

    const showSlide = (idx) => {
        slideIndex = (idx + slides.length) % slides.length;
        slides.forEach((s, i) => s.classList.toggle("is-active", i === slideIndex));
        slideDots.forEach((d, i) => d.classList.toggle("is-active", i === slideIndex));
    };

    const restartTimer = () => {
        clearInterval(slideTimer);
        slideTimer = setInterval(() => showSlide(slideIndex + 1), 5500);
    };

    if (slidePrev) {
        slidePrev.addEventListener("click", () => {
            showSlide(slideIndex - 1);
            restartTimer();
        });
    }

    if (slideNext) {
        slideNext.addEventListener("click", () => {
            showSlide(slideIndex + 1);
            restartTimer();
        });
    }

    slideDots.forEach((dot) => {
        dot.addEventListener("click", () => {
            showSlide(Number(dot.dataset.slide) || 0);
            restartTimer();
        });
    });

    restartTimer();
}

document.querySelectorAll(".filter-bar").forEach((bar) => {
    const group = bar.dataset.filterGroup;
    const selector = group === "programs" ? ".program-item" : ".facility-item";
    const items = document.querySelectorAll(selector);
    const buttons = bar.querySelectorAll(".filter-btn");

    buttons.forEach((btn) => {
        btn.addEventListener("click", () => {
            const filter = btn.dataset.filter;
            buttons.forEach((b) => b.classList.toggle("is-active", b === btn));
            items.forEach((item) => {
                const campuses = (item.dataset.campus || "").split(" ");
                const show = filter === "all" || campuses.includes(filter);
                item.classList.toggle("hidden", !show);
            });
        });
    });
});


