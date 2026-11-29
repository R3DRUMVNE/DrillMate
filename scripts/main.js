import {clearModuleVariables, destroyAllTempElements, destroyAllTimers, moduleVar} from "./moduleScripts/buffer.js";
import {
    linkNewStylesheet,
    appToast,
    scrollController,
    getJSONData,
    appTheme_change,
    appTheme_getThemes,
    animateElement,
    appSettings,
    createElement,
    createSwitchContainer, isExists, updateURL, messageToSW
} from "./moduleScripts/jointScripts.js";
import {startSchetoVodModule} from "./schetovod.js";
import {startDaiCamlockModule} from "./daicamlock.js";
import {startTehPasModule} from "./tehpas.js";
import {startProkachaikaModule} from "./prokachaika.js";

const title = document.querySelector("#programTitle");

const version = "1.5.0";
let mainStringList = null;

if ("serviceWorker" in navigator) {
    navigator.serviceWorker.ready.then((registration) => {
        const isFirstInstall = navigator.serviceWorker.controller === null;

        isFirstInstall ? console.log("SW - NEW SW FOUND! INSTALLED!") : null;

        registration.addEventListener("updatefound", () => {
            const newSW = registration.installing;
            if (newSW) {
                newSW.addEventListener("statechange", () => {
                    if (newSW.state === "installed" && !isFirstInstall) {
                        appToast(mainStringList.updateFound, 5000).then();
                    }
                });
            }
        });
    });
}

document.addEventListener("DOMContentLoaded", async () => {
    appSettings.check();
    await appTheme_getThemes("./objects/themesList.json");
    appTheme_change(appSettings.keys.appTheme);
    mainStringList = await getJSONData("./objects/mainStringList.json");
    menuController.menu.map = await getJSONData("./objects/menuMap.json");
    console.log(appSettings.keys.menuGestures);
    animateElement(document.querySelector("#programHeader"), ["programHeader_startAnim"], ["programHeader_endAnim"]).then(() => {
        menuController.menu.checkURLBeforeCreate();
        appSettings.keys.menuGestures ? menuController.gesture.addListener() : menuController.gesture.deleteListener();
    });

    appSettings.keys.prokachaikaSaveCache && "serviceWorker" in navigator ? messageToSW({
        key: "PROKACHAIKA_CACHE",
        value: true
    }).then().catch(err => console.error(err)) : null;
});
window.onbeforeunload = function () {
    window.scrollTo(0, 0);
};

const menuController = {
    module: {
        container: document.querySelector("#moduleContainer"),
        opened: false
    },
    menu: {
        button: document.querySelector("#menuButton"),
        container: document.querySelector("#menu"),
        map: null,
        shown: false,
        selectedOption: null,
        animation: ["menu_hide", "menu_show"],
        checkURLBeforeCreate: function () {
            const URLParams = new URLSearchParams(window.location.search);
            const URLModule = URLParams.get("module");
            if (isExists(URLModule)) {
                if (URLModule in menuController.menu.map) {
                    addons.list.URLCamlock = URLParams.get("camlock");
                    addons.list.URLPumpModel = URLParams.get("pumpModel");
                    menuController.menu.create();
                    loadModule(menuController.menu.container.querySelector("#" + URLModule), addons.list).then();
                } else {
                    appToast(mainStringList.moduleNotFound, 3000).then();
                    loadDefault();
                }
            } else {
                loadDefault();
            }

            function loadDefault() {
                menuController.menu.create();
                menuController.menu.firstLoad = true;
                animateElement(menuController.menu.container, ["mainMenu_show_start"], ["mainMenu_show_end"]).then();
            }
        },
        create: function () {
            for (let key in menuController.menu.map) {
                const menuOptionContainer = createElement(menuController.menu.container, "section", {
                    id: key,
                    class: "menuOption"
                });

                createElement(menuOptionContainer, "img", {
                    class: "image",
                    src: "./assets/" + key + ".svg",
                    alt: menuController.menu.map[key].name
                });

                createElement(menuOptionContainer, "span", {class: "header"}, menuController.menu.map[key].name);

                createElement(menuOptionContainer, "span", {class: "description"}, menuController.menu.map[key].description);

                menuOptionContainer.onclick = function () {
                    addons.clear();
                    if (menuController.menu.firstLoad) {
                        loadModule(menuOptionContainer, addons.list).then();
                    } else {
                        if (menuOptionContainer !== menuController.menu.selectedOption) {
                            menuController.menu.toggle().then(() => {
                                loadModule(menuOptionContainer, addons.list).then();
                            });
                        }
                    }
                }
            }
        },
        createAdditionalButtons: function () {
            if (!isExists(document.querySelector(".menuHr"))) {
                createElement(menuController.menu.container, "hr", {class: "menuHr"});

                createButton({
                    id: "settingsInfo",
                    class: "menuOption"
                }, function () {
                    showSettingsInfo().then();
                });

                createButton({
                    id: "donate",
                    class: "menuOption"
                }, function () {
                    window.open("https://spasibomir.ru/pay/36185", '_blank');
                });
            }

            function createButton(attributes, btnFunction) {
                const btn = createElement(menuController.menu.container, "section", {
                    ...attributes,
                });
                btn.addEventListener("click", btnFunction);
                createElement(btn, "img", {
                    class: "image",
                    src: "./assets/" + btn.id + ".svg",
                    alt: ""
                });
                createElement(btn, "span", {class: "header"}, mainStringList[btn.id]);
            }
        },
        open: async function () {
            menuController.menu.button.classList.add("menuButton_active");
            menuController.menu.container.style.setProperty("--gestureTransform", "");
            menuController.menu.shown = true;
            await scrollController.disableScroll(false, true);
        },
        close: async function (noEnableScroll) {
            menuController.menu.button.classList.remove("menuButton_active");
            menuController.menu.container.style.setProperty("--gestureTransform", "");
            menuController.menu.shown = false;
            !noEnableScroll ? await scrollController.enableScroll() : null;
        },
        toggle: async function () {
            if (menuController.menu.shown) {
                await animateElement(menuController.menu.container, ["menuNavBar_hide_start"], ["menuNavBar_hide_end"]).then();
                await menuController.menu.close();
            } else {
                await animateElement(menuController.menu.container, ["menuNavBar_show_start"], ["menuNavBar_show_end"])
                await menuController.menu.open();
            }
        },
        activateOption: function (optionContainer) {
            isExists(menuController.menu.selectedOption) ? menuController.menu.selectedOption.classList.remove("menuOption_active") : null;
            menuController.menu.selectedOption = optionContainer;
            menuController.menu.selectedOption.classList.add("menuOption_active");
        }
    },
    gesture: {
        gestureStarted: false,
        startX: null,
        startY: null,
        endX: null,
        endY: null,
        deltaX: null,
        deltaY: null,
        listenerFunctions: {},
        addListener: function () {
            if (isMobile()) {
                menuController.gesture.listenerFunctions.touchStart = function (e) {
                    if (!moduleVar.ignoreMenuControllerGestures && !menuController.menu.firstLoad) {
                        menuController.gesture.startX = e.touches[0].clientX;
                        menuController.gesture.startY = e.touches[0].clientY;
                        //console.log("startX: " + Math.round(menuController.gesture.startX) + "; startY:" + Math.round(menuController.gesture.startY));
                    }
                }

                menuController.gesture.listenerFunctions.touchMove = function (e) {
                    console.log("imcg: " + !moduleVar.ignoreMenuControllerGestures + "; FL: " + !menuController.menu.firstLoad)
                    if (!moduleVar.ignoreMenuControllerGestures && !menuController.menu.firstLoad) {
                        menuController.gesture.endX = e.touches[0].clientX;
                        menuController.gesture.endY = e.touches[0].clientY;
                        menuController.gesture.deltaX = menuController.gesture.startX - menuController.gesture.endX;
                        menuController.gesture.deltaY = menuController.gesture.startY - menuController.gesture.endY;
                        //console.log("endX: " + Math.round(menuController.gesture.endX) + "; endY:" + Math.round(menuController.gesture.endY));

                        if (document.documentElement.clientWidth < 768) {
                            //console.log("DeltaX: " + Math.round(menuController.gesture.deltaX) + "; DeltaY: " + Math.round(menuController.gesture.deltaY));
                            if (menuController.gesture.deltaY >= -10 && menuController.gesture.deltaY <= 10) {
                                if (!menuController.menu.shown) {
                                    if (menuController.gesture.deltaX >= 0 && menuController.gesture.deltaX <= menuController.menu.container.clientWidth) {
                                        menuController.gestureStarted = true;
                                        const gestureTransform = 100 - (menuController.gesture.deltaX / menuController.menu.container.clientWidth * 100);
                                        //console.log("gestureTransform: opening - " + (gestureTransform));
                                        appSettings.keys.animations ? menuController.menu.container.style.setProperty("--gestureTransform", Math.round(gestureTransform) + "%") : null;
                                    }
                                } else {
                                    if (menuController.gesture.deltaX <= 0 && Math.abs(menuController.gesture.deltaX) <= menuController.menu.container.clientWidth) {
                                        menuController.gestureStarted = true;
                                        const gestureTransform = menuController.gesture.deltaX / menuController.menu.container.clientWidth * -100;
                                        //console.log("gestureTransform: closing - " + (gestureTransform));
                                        appSettings.keys.animations ? menuController.menu.container.style.setProperty("--gestureTransform", Math.round(gestureTransform) + "%") : null;
                                    }
                                }
                            }
                        } else {
                            //console.log(">=768px | DeltaY: " + Math.round(menuController.gesture.deltaY) + "; DeltaX: " + Math.round(menuController.gesture.deltaX));
                            if (menuController.gesture.deltaX >= -10 && menuController.gesture.deltaX <= 10) {
                                if (!menuController.menu.shown) {
                                    if (menuController.gesture.startY <= 54 && menuController.gesture.deltaY <= 0 && Math.abs(menuController.gesture.deltaY) <= menuController.menu.container.clientHeight) {
                                        menuController.gestureStarted = true;
                                        const gestureTransform = -100 + ((menuController.gesture.deltaY / menuController.menu.container.clientHeight) * -100);
                                        //console.log("gestureTransform: opening - " + (gestureTransform));
                                        appSettings.keys.animations ? menuController.menu.container.style.setProperty("--gestureTransform", Math.round(gestureTransform) + "%") : null;
                                    }
                                } else {
                                    if (menuController.gesture.deltaY >= 0 && menuController.gesture.deltaY <= menuController.menu.container.clientHeight) {
                                        menuController.gestureStarted = true;
                                        const gestureTransform = menuController.gesture.deltaY / menuController.menu.container.clientHeight * -100;
                                        //console.log("gestureTransform: closing - " + (gestureTransform));
                                        appSettings.keys.animations ? menuController.menu.container.style.setProperty("--gestureTransform", Math.round(gestureTransform) + "%") : null;
                                    }
                                }
                            }
                        }
                    }
                }

                menuController.gesture.listenerFunctions.touchEnd = function () {
                    if (!moduleVar.ignoreMenuControllerGestures && !menuController.menu.firstLoad) {
                        if (menuController.gestureStarted) {
                            if (document.documentElement.clientWidth < 768) {
                                if (!menuController.menu.shown) {
                                    if (menuController.gesture.deltaX >= menuController.menu.container.clientWidth * 0.25) {
                                        animateElement(menuController.menu.container, ["menuNavBar_gestureShow_start"], ["menuNavBar_show_end"]).then(() => {
                                            menuController.menu.open().then();
                                        });
                                    } else {
                                        animateElement(menuController.menu.container, ["menuNavBar_gestureHide_start"], ["menuNavBar_hide_end"]).then(() => {
                                            menuController.menu.close(true).then();
                                        });
                                    }
                                } else {
                                    if (menuController.gesture.deltaX <= 0 && Math.abs(menuController.gesture.deltaX) >= menuController.menu.container.clientWidth * 0.25) {
                                        animateElement(menuController.menu.container, ["menuNavBar_gestureHide_start"], ["menuNavBar_hide_end"]).then(() => {
                                            menuController.menu.close().then();
                                        });
                                    } else {
                                        animateElement(menuController.menu.container, ["menuNavBar_gestureShow_start"], ["menuNavBar_show_end"]).then(() => {
                                            menuController.menu.open().then();
                                        });
                                    }
                                }
                            } else {
                                if (!menuController.menu.shown) {
                                    if (menuController.gesture.deltaY <= 0 && Math.abs(menuController.gesture.deltaY) >= menuController.menu.container.clientHeight * 0.25) {
                                        animateElement(menuController.menu.container, ["menuNavBar_gestureShow_start"], ["menuNavBar_show_end"]).then(() => {
                                            menuController.menu.open().then();
                                        });
                                    } else {
                                        animateElement(menuController.menu.container, ["menuNavBar_gestureHide_start"], ["menuNavBar_hide_end"]).then(() => {
                                            menuController.menu.close(true).then();
                                        });
                                    }
                                } else {
                                    if (menuController.gesture.deltaY >= menuController.menu.container.clientHeight * 0.25) {
                                        animateElement(menuController.menu.container, ["menuNavBar_gestureHide_start"], ["menuNavBar_hide_end"]).then(() => {
                                            menuController.menu.close().then();
                                        });
                                    } else {
                                        animateElement(menuController.menu.container, ["menuNavBar_gestureShow_start"], ["menuNavBar_show_end"]).then(() => {
                                            menuController.menu.open().then();
                                        });
                                    }
                                }
                            }
                            menuController.gestureStarted = false;
                        }
                        menuController.gesture.startX = 0;
                        menuController.gesture.startY = 0;
                        menuController.gesture.endX = 0;
                        menuController.gesture.endY = 0;
                        menuController.gesture.deltaX = 0;
                        menuController.gesture.deltaY = 0;
                    }
                }

                document.body.addEventListener("touchstart", menuController.gesture.listenerFunctions.touchStart);
                document.body.addEventListener("touchmove", menuController.gesture.listenerFunctions.touchMove, {passive: false});
                document.body.addEventListener("touchend", menuController.gesture.listenerFunctions.touchEnd);
            }
        },
        deleteListener: function () {
            document.body.removeEventListener("touchstart", menuController.gesture.listenerFunctions.touchStart);
            document.body.removeEventListener("touchmove", menuController.gesture.listenerFunctions.touchMove, {passive: false});
            document.body.removeEventListener("touchend", menuController.gesture.listenerFunctions.touchEnd);
        }
    },
};

menuController.menu.button.addEventListener("click", function () {
    menuController.menu.toggle().then();
});

const addons = {
    clear: function () {
        for (let i in this.list) {
            this.list[i] = null;
        }
    },
    list: {
        URLCamlock: null,
        URLPumpModel: null,
    }
};

export async function loadModule(optionContainer, addons) {
    title.innerHTML = "DrillMate - " + menuController.menu.map[optionContainer.id].name;
    linkNewStylesheet(optionContainer.id);
    linkNewStylesheet(optionContainer.id + "Adaptive");

    clearModuleVariables();
    destroyAllTempElements();
    destroyAllTimers();

    updateURL({module: optionContainer.id});

    menuController.module.opened ? await animateElement(menuController.module.container, ["module_hide_start"], ["module_hide_end"]) : null;
    menuController.module.container.innerHTML = "";

    if (menuController.menu.firstLoad) {
        await animateElement(menuController.menu.container, ["mainMenu_hide_start"], ["mainMenu_hide_end"]);
        menuController.menu.firstLoad = false;
    }
    menuController.menu.container.classList.replace("mainMenu", "menuNavBar");
    menuController.menu.container.classList.replace("mainMenu_hide_end", "menuNavBar_hide_end");
    menuController.menu.container.classList.add("menuNavBar_gesture_move");
    menuController.menu.createAdditionalButtons();

    switch (optionContainer.id) {
        case "schetovod":
            await startSchetoVodModule(menuController.module.container, menuController.menu.map[optionContainer.id].name, optionContainer.id);
            break;
        case "daicamlock":
            await startDaiCamlockModule(menuController.module.container, menuController.menu.map[optionContainer.id].name, optionContainer.id, addons);
            break;
        case "tehpas":
            linkNewStylesheet(optionContainer.id + "Print");
            await startTehPasModule(menuController.module.container, menuController.menu.map[optionContainer.id].name, optionContainer.id);
            break;
        case "prokachaika":
            await startProkachaikaModule(menuController.module.container, menuController.menu.map[optionContainer.id].name, optionContainer.id, addons);
            break;
    }
    animateElement(menuController.module.container, ["module_show_start"], ["module_show_end"]).then();
    window.scrollTo(0, 0);

    menuController.menu.button.disabled = false;
    menuController.module.opened = true;
    menuController.menu.activateOption(optionContainer);
}

async function showSettingsInfo() {
    scrollController.disableScroll(true).then();
    const settingsInfoContainer = createElement(document.body, "div", {
        id: "settingsInfoContainer",
        class: "unPadContainer popUp"
    });

    createElement(settingsInfoContainer, "div", {id: "settingsInfoHeader", class: "defaultContainer"}, mainStringList);

    const itemsContainer = createElement(settingsInfoContainer, "div", {class: "itemsContainer"});

    createElement(itemsContainer, "div", {id: "infoText"}, mainStringList["infoText"][0] + version + mainStringList["infoText"][1]);

    const settingsContainer = createElement(itemsContainer, "div", {id: "settingsContainer"});

    createElement(settingsContainer, "span", {id: "settingsHeader"}, mainStringList);
    const settingsItems = createElement(settingsContainer, "div", {id: "settingsItems"});

    const themeSelectContainer = createElement(settingsItems, "div", {
        id: "themeSelectContainer",
        class: "inpContainer"
    });
    createElement(themeSelectContainer, "span", {id: "themeSelectSpan"}, mainStringList);
    const themeSelect = createElement(themeSelectContainer, "select", {id: "themeSelect"}, mainStringList);
    themeSelect.value = appSettings.keys.appTheme;
    themeSelect.addEventListener("change", () => {
        appTheme_change(themeSelect.value);
        appSettings.set("appTheme", themeSelect.value);
    });

    const animCheckbox = createSwitchContainer(settingsItems, {}, {id: "animCheckbox"}, {id: "animCheckboxLabel"}, mainStringList);
    animCheckbox.checked = appSettings.keys.animations;
    animCheckbox.addEventListener("change", () => {
        appSettings.set("animations", animCheckbox.checked);
    });

    if (isMobile()) {
        const menuGesturesCheckbox = createSwitchContainer(settingsItems, {}, {id: "menuGesturesCheckbox"}, {id: "menuGesturesCheckboxLabel"}, mainStringList);
        menuGesturesCheckbox.checked = appSettings.keys.menuGestures;
        menuGesturesCheckbox.addEventListener("change", () => {
            appSettings.set("menuGestures", menuGesturesCheckbox.checked);
            menuGesturesCheckbox.checked ? menuController.gesture.addListener() : menuController.gesture.deleteListener();
        });
    }

    const assistantCheckbox = createSwitchContainer(settingsItems, {}, {id: "assistantCheckbox"}, {id: "assistantCheckboxLabel"}, mainStringList);
    assistantCheckbox.checked = appSettings.keys.assistant;
    assistantCheckbox.addEventListener("change", () => {
        appSettings.set("assistant", assistantCheckbox.checked);
        appToast(mainStringList.nextEntranceChanges, 3000).then();
    });

    const tehpasSaveHistoryCheckbox = createSwitchContainer(settingsItems, {}, {id: "tehpasSaveHistoryCheckbox"}, {id: "tehpasSaveHistoryCheckboxLabel"}, mainStringList);
    tehpasSaveHistoryCheckbox.checked = appSettings.keys.tehpasSaveHistory;
    tehpasSaveHistoryCheckbox.addEventListener("change", () => {
        appSettings.set("tehpasSaveHistory", tehpasSaveHistoryCheckbox.checked);
    });

    const prokachaikaSaveCacheCheckbox = createSwitchContainer(settingsItems, {}, {id: "prokachaikaSaveCacheCheckbox"}, {id: "prokachaikaSaveCacheCheckboxLabel"}, mainStringList);
    prokachaikaSaveCacheCheckbox.checked = appSettings.keys.prokachaikaSaveCache;
    prokachaikaSaveCacheCheckbox.addEventListener("change", async () => {
        messageToSW({key: "PROKACHAIKA_CACHE", value: prokachaikaSaveCacheCheckbox.checked})
            .then(response => appToast(response.answer, 3000).then())
            .catch(err => console.error(err));
        appSettings.set("prokachaikaSaveCache", prokachaikaSaveCacheCheckbox.checked);
    });

    const bugButton = createElement(itemsContainer, "button", {id: "bugButton", class: "iconButton"}, mainStringList);
    createElement(bugButton, "img", {id: "bugButtonImg", src: "./assets/bugReport.svg"});
    bugButton.addEventListener("click", () => {
        animateElement(settingsInfoContainer, ["popUp_close_start"], ["popUp_close_end"]).then(() => {
            settingsInfoContainer.remove();
            showBugReport();
        });
    });

    const downloadButton = createElement(itemsContainer, "button", {
        id: "downloadButton",
        class: "iconButton"
    }, mainStringList);
    createElement(downloadButton, "img", {id: "downloadButtonImg", src: "./assets/download.svg"});
    downloadButton.addEventListener("click", () => {
        window.open("https://github.com/R3DRUMVNE/DrillMate/wiki", '_blank');
    });

    const closeButton = createElement(itemsContainer, "button", {id: "closeButton"}, mainStringList);
    closeButton.addEventListener("click", () => {
        scrollController.disableScroll(false, true);
        animateElement(settingsInfoContainer, ["popUp_close_start"], ["popUp_close_end"]).then(() => {
            settingsInfoContainer.remove();
        });
    });
    animateElement(settingsInfoContainer, ["popUp_open_start"], ["popUp_open_end"]).then();
}

function showBugReport() {
    const bugReportContainer = createElement(document.body, "div", {
        id: "bugReportContainer",
        class: "unPadContainer popUp"
    });

    createElement(bugReportContainer, "div", {id: "bugReportHeader", class: "defaultContainer"}, mainStringList);

    const itemsContainer = createElement(bugReportContainer, "div", {class: "itemsContainer"});

    createElement(itemsContainer, "span", {id: "bugReportInfo"}, mainStringList);

    const clientInfo = "ОС: " + getOS() + "<br>Тачскрин: " + (isMobile() ? "Да" : "Нет") + "<br>Браузер: " + getBrowser().name + " ver " + getBrowser().version + "<br>Viewport: " + window.innerWidth + "x" + window.innerHeight + "<br>Режим: " + getStatus();
    const clientInfoContainer = createElement(itemsContainer, "div", {
        id: "clientInfoContainer",
        class: "defaultContainer"
    }, clientInfo);

    const copyButton = createElement(itemsContainer, "button", {id: "copyButton"}, mainStringList);
    copyButton.onclick = function () {
        navigator.clipboard.writeText(clientInfoContainer.innerHTML.replaceAll("<br>", "\n")).then(async function () {
            appToast("Скопировано в буфер обмена", 3000).then(() => {
                window.open("tg://resolve?domain=r3drumvne", '_blank');
            });
        }, function () {
            appToast("Произошла ошибка при копировании текста", 1500).then();
        });
    }

    const closeButton = createElement(itemsContainer, "button", {id: "closeButton"}, mainStringList);
    closeButton.onclick = function () {
        animateElement(bugReportContainer, ["popUp_close_start"], ["popUp_close_end"]).then(() => {
            scrollController.disableScroll(false, true).then();
            bugReportContainer.remove();
        });
    }
    animateElement(bugReportContainer, ["popUp_open_start"], ["popUp_open_end"]).then();
}

function getStatus() {
    return navigator.onLine ? "Онлайн" : "Офлайн";
}

function getOS() {
    const userDeviceArray = [
        {device: 'Android', platform: /Android/},
        {device: 'iPhone', platform: /iPhone/},
        {device: 'iPad', platform: /iPad/},
        {device: 'Symbian', platform: /Symbian/},
        {device: 'Windows Phone', platform: /Windows Phone/},
        {device: 'Tablet OS', platform: /Tablet OS/},
        {device: 'Linux', platform: /Linux/},
        {device: 'Windows', platform: /Windows NT/},
        {device: 'Macintosh', platform: /Macintosh/}
    ];

    for (let i = 0; i < userDeviceArray.length; i++) {
        if (userDeviceArray[i].platform.test(navigator.userAgent)) {
            return userDeviceArray[i].device;
        }
    }
    return "Unknown";
}

function getBrowser() {
    const userAgent = navigator.userAgent;
    const browserName = userAgent.match(/(opera|chrome|safari|firefox|msie|trident(?=\/))\/?\s*(\d+)/i) || [];
    const browser = {};

    if (/trident/i.test(browserName[0])) {
        const rv = /\brv[ :]+(\d+)/g.exec(userAgent) || [];
        browser.name = "IE";
        browser.version = rv[1];
    } else {
        browser.name = browserName[1] ? browserName[1] : null;
        browser.version = browserName[2] ? browserName[2] : null;
    }

    if (!isExists(browser.name) || !isExists(browser.version)) {
        return "Unknown Browser";
    }
    return browser;
}

function isMobile() {
    return "ontouchstart" in window || navigator.maxTouchPoints > 0;
}
