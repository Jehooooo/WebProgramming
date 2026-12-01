const splash = document.getElementById("splash");
const pageShell = document.getElementById("pageShell");

if (splash && pageShell) {
    setTimeout(() => {
        const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
        const finishReveal = () => {
            splash.classList.add("hidden");
            pageShell.classList.remove("hidden");
            pageShell.classList.add("is-entered");
            if (window.location.hash) {
                const target = document.querySelector(window.location.hash);
                if (target) target.scrollIntoView();
            }
        };

        if (reduced) {
            finishReveal();
        } else {
            splash.classList.add("is-leaving");
            setTimeout(finishReveal, 420);
        }
    }, 5000);
}

const colorSchemeMeta = document.querySelector('meta[name="color-scheme"]');
const themeToggle = document.getElementById("themeToggle");
const darkMedia = window.matchMedia("(prefers-color-scheme: dark)");

function getSystemScheme() {
    return darkMedia.matches ? "dark" : "light";
}

function getStoredScheme() {
    try {
        const value = localStorage.getItem("theme") || localStorage.getItem("color-scheme");
        return value === "light" || value === "dark" ? value : null;
    } catch (e) {
        return null;
    }
}

function applyScheme(stored) {
    colorSchemeMeta.content = stored ?? "light dark";
}

if (themeToggle) {
    themeToggle.addEventListener("click", () => {
        const system = getSystemScheme();
        const rendered = getStoredScheme() ?? system;
        const target = rendered === "dark" ? "light" : "dark";

        try { localStorage.setItem("theme", target); } catch (e) {}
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
        if (portalAlert) portalAlert.textContent = "Welcome to UCC San Fernando!";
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
const searchableCards = document.querySelectorAll(".hero-card, .list-card");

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
        matches[0].scrollIntoView({ behavior: "smooth", block: "start" });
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
