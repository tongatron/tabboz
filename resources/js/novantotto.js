/*
 * Novantotto
 * Copyright (c) 2024 Andrea Bonomi
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 */

((exports) => {

    _resolve = null;
    _activeWindowHwnd = null;
    _isOpen = false;

    const SM_CXSCREEN = 0;
    const SM_CYSCREEN = 1;
    const VK_ESCAPE = 0x1B;
    const WM_KEYDOWN = 0x100;
    const WM_COMMAND = 0x0111;
    const CW_USEDEFAULT = 0x8000;
    const CW_SKIPRESIZE = 0x8888;

    const WINDOW_TMPL = `
        <div class="window messagebox">
          <div class="title-bar">
            <div class="title-bar-text">title</div>
            <div class="title-bar-controls">
              <button class="control61536" aria-label="Close"></button>
            </div>
          </div>
          <div class="menubar"><ul class="main-menu"></div>
          <div class="window-body">
          </div>
        </div>`;
    const MESSAGE_BOX_TMPL = `
        <div class="window messagebox">
          <div class="title-bar">
            <div class="title-bar-text">title</div>
            <div class="title-bar-controls">
              <button class="control61536" aria-label="Close"></button>
            </div>
          </div>
          <div class="window-body">
            <div class="container">
              <img src="" class="icon" height="32" width="32" />
              <p class="content">content</p>
            </div>
            <section class="field-row">
              <button class="ok default control1">OK</button>
              <button class="cancel default control2">Cancel</button>
              <button class="default control6">Yes</button>
              <button class="default control7">No</button>
            </section>
          </div>
        </div>`;
    const WALL_TMPL = `<div class="wall" id="wall"></div>`;
    const SHUTDOWN_TMPL = `<div class="shutdown"><span>It's now safe to turn off<br/>your computer.</span></div>`;
    const DESKTOP_ICON_TMPL = `
          <label class="desktop-item">
            <div class="icon"><img src="" /></div>
            <div class="icon-text"></div>
          </label>
        </div>`;

    function addMainMenu(mainMenuEl) {
        let mainMenuElement = mainMenuEl;
        let activated = false;

        if (!mainMenuElement) {
            return;
        }

        // Add event listener for click on menu items
        mainMenuElement.querySelectorAll('li').forEach((item) => {
            item.addEventListener('click', (event) => {
                const classList = event.target.classList;
                if (!classList.contains('disabled') && !classList.contains('menu') && !classList.contains('hotkey')) {
                    mainMenuClick(item);
                }
            });
        });

        // Add event listener for click on submenu items
        mainMenuElement.querySelectorAll('li > ul li').forEach((item) =>
            item.addEventListener('click', (event) => {
                if (item.classList.contains('disabled')) {
                    event.preventDefault();
                } else {
                    closeMenu();
                }
            })
        );

        // Disable click behavior for menu items with the disabled class
        mainMenuElement.querySelectorAll('li.disabled').forEach((item) =>
            item.addEventListener('click', (event) => event.preventDefault())
        );

        // Click on main menu
        function mainMenuClick(el) {
            // Calculate submenu position
            const submenu = el.querySelector('ul');
            const style = getComputedStyle(el);
            const top = parseInt(style.paddingBottom, 10) +
                parseInt(style.paddingTop, 10) +
                el.offsetTop +
                el.offsetHeight -
                2;

            // Set the submenu position
            submenu.style.position = 'absolute';
            submenu.style.top = top + 'px';
            submenu.style.left = el.offsetLeft + 'px';
            submenu.style.zIndex = 100;

            // Toggle the submenu visibility
            const activated = !submenu.hidden;
            if (!activated) {
                el.classList.remove('active-menu');
                submenu.style.display = 'none';
            } else {
                el.classList.add('active-menu');
                submenu.style.display = 'block';
            }

            // Hide other active menus
            if (activated) {
                mainMenuElement.querySelectorAll('.active-menu').forEach((item) => {
                    if (item.offsetLeft !== el.offsetLeft) {
                        item.classList.remove('active-menu');
                        item.querySelector('ul').style.display = 'none';
                    }
                });
            }
        }

        // Close the menu
        function closeMenu() {
            activated = false;
            mainMenuElement.querySelectorAll('.active-menu').forEach((item) => {
                item.classList.remove('active-menu');
                item.querySelector('ul').style.display = 'none';
            });
        }

        // Bind the 'Esc' key press to close the main menu
        document.addEventListener('keyup', (e) => {
            if (e.keyCode === 27) {
                closeMenu();
            }
        });

        // Bind a click event to the document to close the menu when clicking outside
        document.addEventListener('click', (event) => {
            if (!event.target.classList.contains('active-menu') && !event.target.closest('.active-menu')) {
                closeMenu();
            }
        });
    }


    function generateMenuHTML(menuStructure) {
        function generateMenuItemHTML(item, level) {
            const label = item.label.replace('&', '');
            let html = `<li class="${item.kind == 'separator' ? 'separator' : `menu menu${item.menu_id}`}">${label}</li>`;
            if (item.items && item.items.length > 0) {
                html += '<ul>';
                for (const subItem of item.items) {
                    html += generateMenuItemHTML(subItem, level + 1);
                }
                html += '</ul>';
            }
            return html;
        }

        let html = '<ul class="main-menu">';
        for (const menu of menuStructure) {
            const label = menu.label.replace('&', '');
            html += `<li>${label}`;
            if (menu.items && menu.items.length > 0) {
                html += '<ul>';
                for (const item of menu.items) {
                    html += generateMenuItemHTML(item, 1);
                }
                html += '</ul>';
            }
            html += '</li>';
        }
        html += '</ul>';
        return html;
    }

    // Add main menu to a window
    async function addMenuToWindow(hWnd, lpMenuName) {
        const menuName = UTF8ToString(lpMenuName);
        const win = document.querySelector(`#win${hWnd}`);
        if (win != null) {
            // Retrieve the menu
            const response = await fetch(`resources/menus/${menuName}.json`);
            const menu = await response.json();
            win.querySelector('.menubar').innerHTML = generateMenuHTML(menu);
            // Activate the menu
            addMainMenu(win);
        }
    }

    // Make a window draggrable
    function makeDraggable(element) {
        element.addEventListener('mousedown', function(e) {
            if (e.target.classList.contains('title-bar') || e.target.classList.contains('title-bar-text')) {
                const offsetX = e.clientX - parseInt(window.getComputedStyle(this).left);
                const offsetY = e.clientY - parseInt(window.getComputedStyle(this).top);

                function mouseMoveHandler(event) {
                    element.style.top = (event.clientY - offsetY) + 'px';
                    element.style.left = (event.clientX - offsetX) + 'px';
                }

                function reset() {
                    window.removeEventListener('mousemove', mouseMoveHandler);
                    window.removeEventListener('mouseup', reset);
                }

                window.addEventListener('mousemove', mouseMoveHandler);
                window.addEventListener('mouseup', reset);
            }
        });
    }

    // Stop waiting for an event
    function stopWaiting() {
        if (_resolve) {
            _resolve();
            _resolve = null;
        }
    }

    // Wait for an event
    function waitEvent() {
        return new Promise((resolve, reject) => {
            stopWaiting();
            _resolve = resolve;
        });
    }

    // Create elements form HTML
    function createElementFromHTML(html) {
        const template = document.createElement('template');
        template.innerHTML = html.trim();
        const result = template.content.children;
        if (result.length === 1) {
            return result[0];
        } else {
            return result;
        }
    }

    // Change the active window
    function setActiveWindow(hWnd) {
        _activeWindowHwnd = hWnd;
        document.querySelectorAll('#screen > .window').forEach(win => {
            win.inert = win.id !== 'win' + hWnd;
        });
        // Add 'inactive' class to other windows
        document.querySelectorAll(".title-bar").forEach(element => {
            if (!element.classList.contains("inactive")) {
                element.classList.add("inactive");
            }
        });
        // Remove 'inactive' class from the active window
        const element = document.querySelector(`#win${hWnd} .title-bar`);
        if (element != null) {
            element.classList.remove("inactive");
            const win = element.closest('.window');
            queueMicrotask(() => {
                if (!win.isConnected || win.inert || win.contains(document.activeElement)) return;
                const button = [...win.querySelectorAll('.ok,.button_ok,button:not(:disabled)')]
                    .find(control => control.getClientRects().length);
                button?.focus({preventScroll:true});
            });
        }
    };

    // Show/hide a window
    function showWindow(hWnd, show) {
        const win = document.querySelector('#win' + hWnd);
        if (win != null) {
            win.style.display = show ? 'block' : 'none';
            return true;
        } else {
            return false;
        }
    };

    // Show/hide all the windows
    function showApp(show) {
        document.querySelectorAll('.window,.wall').forEach((item) => item.style.display = show ? 'block' : 'none');
    };

    // Get the URL of a given icon
    function iconURL(icon) {
        return `resources/icons/${icon}.gif`;
    }

    // Associate a icon with a window
    function setIcon(hWnd, icon) {
        const element = document.querySelector(`#win${hWnd} .title-bar-text`);
        if (element != null) {
            const src = iconURL(UTF8ToString(icon));
            element.innerHTML = `<img src="${src}" height="16" />` + element.innerText
        }
    };

    // Change the position and dimensions of the specified window
    function moveWindow(hWnd, X, Y, nWidth, nHeight) {
        const win = document.querySelector(`#win${hWnd}`);
        if (win == null) {
            return false;
        } else {
            win.style.left = X + 'px';
            win.style.top = Y + 'px';
            win.style.width = nWidth + 'px';
            win.style.height = nHeight + 'px';
            return true;
        }
    };

    // Draw an image on a canvas
    async function drawImage(hWnd, lpCanvasClass, lpBitmapName, x, y) {
        const canvasClass = UTF8ToString(lpCanvasClass);
        const imageId = UTF8ToString(lpBitmapName);
        const canvas = document.querySelector(`#win${hWnd} .${canvasClass}`);
        if (canvas) {
            // Load image
            const url = window.tabbozSim ? window.tabbozSim.immagine(`resources/bitmaps/${imageId}.png`) : `resources/bitmaps/${imageId}.png`;
            const image = new Image();
            await new Promise(r => image.onload = r, image.src = url);
            // Draw image
            canvas.getContext("2d").drawImage(image, x, y);
        }
    }

    // Retrieve the dimensions of a specified window
    function getWindowRectDimension(hWnd, dimension) {
        const win = document.querySelector(`#win${hWnd}`);
        if (win == null) {
            return 0;
        }
        const style = getComputedStyle(win);
        switch (dimension) {
            case 0: // left
                return parseInt(style.left);
            case 1: // top
                return parseInt(style.top);
            case 2: // right
                return parseInt(style.left) + parseInt(style.width);
            case 3: // bottom
                return parseInt(style.top) + parseInt(style.height);
            default:
                return 0;
        }
    }

    // Set the title or text of a control in a dialog box
    function setDlgItemText(hWnd, nIDDlgItem, lpString) {
        let control = document.querySelector(`#win${hWnd} .control${nIDDlgItem}`);
        if (control == null) {
            return false;
        } else if (control.tagName == "INPUT") {
            if (control.type == "radio") {
                // Set radio label
                const label = control.parentNode.querySelector("label");
                if (label != null) {
                    label.innerText = window.tabbozSim ? window.tabbozSim.testo(UTF8ToString(lpString)) : UTF8ToString(lpString);
                }
            } else {
                // Set text
                control.value = UTF8ToString(lpString);
            }
        } else {
            const value = window.tabbozSim ? window.tabbozSim.testo(UTF8ToString(lpString)) : UTF8ToString(lpString);
            control.innerText = value;
            control.toggleAttribute("data-blank", !value.trim());
        }
        return true;
    }

    // Retrieve the title or text associated with a control in a dialog box
    function getDlgItemText(hWnd, nIDDlgItem, lpString, nMaxCount) {
        let control = document.querySelector(`#win${hWnd} input.control${nIDDlgItem}`);
        if (control != null) {
            stringToUTF8(control.value, lpString, nMaxCount);
            return control.value.length;
        }
        control = document.querySelector(`#win${hWnd} .control${nIDDlgItem}`);
        if (control != null) {
            stringToUTF8(control.innerText, lpString, nMaxCount);
            return control.innerText.length;
        } else {
            return 0;
        }
    }

    // Set the check state of a radio button or check box
    function setCheck(hWnd, nIDDlgItem, wParam) {
        const control = document.querySelector(`#win${hWnd} .control${nIDDlgItem}`);
        if (control != null) {
            control.checked = (wParam != 0);
        }
        return 0;
    }

    // Get the check state of a radio button or check box
    function getCheck(hWnd, nIDDlgItem) {
        const control = document.querySelector(`#win${hWnd} .control${nIDDlgItem}`);
        if (control != null) {
            return control.checked;
        }
        return 0;
    }

    // Add a string to the list box of a combo box
    function comboBoxAddString(hWnd, nIDDlgItem, lpString) {
        const control = document.querySelector(`#win${hWnd} select.control${nIDDlgItem}`);
        if (control != null) {
            const option = document.createElement('option');
            option.text = UTF8ToString(lpString);
            control.add(option, 0);
        }
        return 0;
    }

    // Select a string in the list of a combo box
    function comboBoxSelect(hWnd, nIDDlgItem, wParam) {
        const control = document.querySelector(`#win${hWnd} select.control${nIDDlgItem}`);
        if (control != null) {
            control.selectedIndex = wParam;
        }
        return 0;
    }

    // Retrieve the specified system metric
    function getSystemMetrics(nIndex) {
        switch (nIndex) {
            case SM_CXSCREEN:
                return parseInt(getComputedStyle(document.getElementById('screen')).width);
            case SM_CYSCREEN:
                return parseInt(getComputedStyle(document.getElementById('screen')).height);
            default:
                return 0;
        }
        return 0;
    }

    function createWindow(html, hWnd, x, y, width, height, lpCaption, dwStyle, dwExStyle, parentWindowId) {
        const wall = createElementFromHTML(WALL_TMPL);
        const win = createElementFromHTML(html || WINDOW_TMPL);
        // Hide the window
        win.style.display = 'none';
        // Set window id
        wall.id = 'wall' + hWnd;
        win.id = 'win' + hWnd;
        // Add to the screen
        const destination = document.getElementById('screen');
        const top = Array.from(destination.querySelectorAll('.window'), w => Number(w.style.zIndex));
        const layer = Math.max(0, ...top) + 1;
        wall.style.zIndex = layer;
        win.style.zIndex = layer + 1;
        destination.appendChild(wall);
        destination.appendChild(win);
        // Set window position
        setWindowInitialPosition(win, x, y, width, height, parentWindowId);
        // Make the window draggrable
        makeDraggable(win);
        // Set title
        if (lpCaption) {
            win.querySelector('.title-bar-text').innerText = UTF8ToString(lpCaption);
        }
        return win;
    }

    // Show a message box
    async function messageBox(hWnd, lpText, lpCaption, uType, parentWindowId) {
        const c = createWindow(MESSAGE_BOX_TMPL, hWnd, 0, 0, CW_SKIPRESIZE, CW_SKIPRESIZE, lpCaption, 0, 0, parentWindowId);
        // Icon
        if (uType & 0x00000020) { // MB_ICONQUESTION
            c.querySelector('img').src = "resources/icons/novantotto/102.png";
        } else if (uType & 0x00000010) { // MB_ICONSTOP
            c.querySelector('img').src = "resources/icons/novantotto/103.png";
        } else if (uType & 0x00000030) { // MB_ICONEXCLAMATION
            c.querySelector('img').src = "resources/icons/novantotto/101.png";
        } else if (uType & 0x00000040) { // MB_ICONINFORMATION
            c.querySelector('img').src = "resources/icons/novantotto/104.png";
        }
        // Buttons
        if (uType & 0x00000001) { // MB_OKCANCEL
            c.querySelector('.control1').style.display = 'inline';
            c.querySelector('.control2').style.display = 'inline';
            c.querySelector('.control6').style.display = 'none';
            c.querySelector('.control7').style.display = 'none';
            c.querySelector('.control1').focus({
                focusVisible: true
            });
        } else if (uType & 0x00000004) { // MB_YESNO
            c.querySelector('.control1').style.display = 'none';
            c.querySelector('.control2').style.display = 'none';
            c.querySelector('.control6').style.display = 'inline';
            c.querySelector('.control7').style.display = 'inline';
            c.querySelector('.control6').focus({
                focusVisible: true
            });
        } else { // MB_OK
            c.querySelector('.control1').innerText = 'OK';
            c.querySelector('.control1').style.display = 'inline';
            c.querySelector('.control2').style.display = 'none';
            c.querySelector('.control6').style.display = 'none';
            c.querySelector('.control7').style.display = 'none';
            c.querySelector('.control1').focus({
                focusVisible: true
            });
        }
        // Set message
        const sim = window.tabbozSim;
        c.querySelector('.content').innerText = sim ? sim.testo(UTF8ToString(lpText)) : UTF8ToString(lpText);
        const caption = c.querySelector('.title-bar-text');
        if (sim && caption) caption.innerText = sim.testo(caption.innerText);
        // Set focus
        if (uType & 0x00000001) { // MB_OKCANCEL
            c.querySelector('.control1').focus({
                focusVisible: true
            });
        } else if (uType & 0x00000004) { // MB_YESNO
            c.querySelector('.control6').focus({
                focusVisible: true
            });
        } else { // MB_OK
            c.querySelector('.control1').focus({
                focusVisible: true
            });
        }
        // Activate the window
        setActiveWindow(hWnd);
        // Show window
        showWindow(hWnd, 1);
        // Center the dialog
        centerDialog(c);
    };

    // Center the dialog
    function centerDialog(element) {
        let x = parseInt(getComputedStyle(document.getElementById('screen')).width);
        let y = parseInt(getComputedStyle(document.getElementById('screen')).height);
        let w = parseInt(getComputedStyle(element).width);
        let h = parseInt(getComputedStyle(element).height);
        x = (x - w) / 2;
        y = (y - h) / 2;
        element.style.left = x + 'px';
        element.style.top = y + 'px';
    }

    // Show dialog box
    async function dialogBox(hWnd, dialog, parentWindowId, hInstance) {
        // Load html
        const response = await fetch("resources/dialogs/includes/" + dialog + ".inc.html");
        let html = await response.text();
        if (window.tabbozSim) html = window.tabbozSim.finestra(html, dialog);
        const win = createWindow(html, hWnd, CW_USEDEFAULT, CW_USEDEFAULT, CW_SKIPRESIZE, CW_SKIPRESIZE, null, 0, 0, parentWindowId);
        // Activate the window
        setActiveWindow(hWnd);
        // Add menu
        addMainMenu(win);
        modernDialog(win, dialog);
        // Allocate a control for each child
        win.querySelectorAll('.dlg_item').forEach(element => {
            const hMenu = Number(element.className.match(/\d+/));
            const dataClass = element.getAttribute('data-class');
            if (hMenu != -1 && dataClass) {
                const lpClassName = _malloc(128);
                stringToUTF8(dataClass, lpClassName, 128);
                _AllocateControl(hInstance, lpClassName, hWnd, hMenu);
                _free(lpClassName);
            }
        });
        // Show window
        showWindow(hWnd, 1);
    }

    // Destroy a window
    function destroyWindow(hWnd) {
        const destination = document.getElementById('screen');
        destination.removeChild(document.getElementById('wall' + hWnd));
        destination.removeChild(document.getElementById('win' + hWnd));
    }

    // Set window position
    function setWindowInitialPosition(win, x, y, width, height, parentWindowId) {
        if (x != CW_USEDEFAULT) {
            win.style.left = parseInt(x) + 'px';
            win.style.top = parseInt(y) + 'px';
        } else if (parentWindowId >= 0) {
            const parent = document.getElementById('win' + parentWindowId);
            if (parent != null) {
                const style = getComputedStyle(parent);
                win.style.left = (parseInt(style.left) + 40) + 'px';
                win.style.top = (parseInt(style.top) + 40) + 'px';
            }
        }
        switch (width) {
            case CW_SKIPRESIZE:
                break;
            case CW_USEDEFAULT:
                win.style.width = 600 + 'px';
                break;
            default:
                win.style.width = width + 'px';
        }
        switch (height) {
            case CW_SKIPRESIZE:
                break;
            case CW_USEDEFAULT:
                win.style.height = 400 + 'px';
                break;
            default:
                win.style.height = height + 'px';
        }
    }

    // Load a string resource into a buffer
    function loadString(uID, lpBuffer, cchBufferMax) {
        const value = window.strings[uID] || "";
        stringToUTF8(value, lpBuffer, cchBufferMax);
        return value.length;
    };

    // Load strings
    async function loadStringResources() {
        const response = await fetch("resources/strings/strings.json");
        window.strings = await response.json();
        // Pacchetto del simulatore scelto: sostituisce le frasi che ridefinisce.
        const pack = window.tabbozSim ? await window.tabbozSim.pronto : null;
        if (pack && pack.stringhe) Object.assign(window.strings, pack.stringhe);
    };

    // Preload
    async function preload() {
        const response = await fetch("resources/bitmaps/list.json");
        (await response.json()).data.forEach(element => {
            (new Image()).src = `resources/bitmaps/${element}`;
        });
    }

    // Calculate the position of an event
    function calculateClickPosition(event) {
        // Get click position
        const rect = event.target.getBoundingClientRect();
        const canvas = event.target instanceof HTMLCanvasElement;
        const x = (event.clientX - rect.left) * (canvas ? event.target.width / rect.width : 1);
        const y = (event.clientY - rect.top) * (canvas ? event.target.height / rect.height : 1);
        // low-order word specifies the x-coordinate, high-order word specifies the y-coordinate
        return ((y & 0xffff) << 16) + (x & 0xffff);
    }

    // Return true if element is a checkbox
    function isCheckbox(element) {
        return element.nodeName == "INPUT" && element.type == "checkbox";
    }

    // Add event listener
    function eventListenerSetup() {
        document.querySelector('body').addEventListener('click', eventHandler);
        document.querySelector('body').addEventListener('keydown', eventHandler);
        document.querySelector('body').addEventListener('input', eventHandler);
    }

    function eventHandler(event) {
        const target = event.target;
        const win = target.closest('.window');
        if (!win || win.inert || win.id !== 'win' + _activeWindowHwnd) return;

        if (event.type === 'keydown') {
            if (event.key !== 'Escape' || event.repeat) return;
            event.preventDefault();
            if (win.classList.contains('messagebox')) {
                const choice = [...win.querySelectorAll('.cancel,.control7,.ok')]
                    .find(button => button.getClientRects().length);
                choice?.click();
                return;
            }
            _PostMessage(_activeWindowHwnd, WM_KEYDOWN, VK_ESCAPE, 0);
        } else {
            const match = String(target.className).match(/(?:^|\s)(?:control|menu)(\d+)\b/);
            if (!match || (event.type === 'input' && target.matches('[type=checkbox],[type=radio]'))) return;
            let command = Number(match[1]);
            if (win.classList.contains('messagebox') && command === 61536) {
                const choice = [...win.querySelectorAll('.cancel,.control7,.ok')]
                    .find(button => button.getClientRects().length);
                choice?.click();
                return;
            }
            _PostMessage(_activeWindowHwnd, WM_COMMAND, command,
                event.type === 'click' ? calculateClickPosition(event) : 0);
        }
        stopWaiting();
    }

    // Display shutdown screen
    function shutdown() {
        const element = createElementFromHTML(SHUTDOWN_TMPL);
        element.style.display = 'block';
        document.getElementById('screen').appendChild(element);
    }

    // Add an icon to the desktop
    function addDesktopIcon(name, icon, title) {
        const element = createElementFromHTML(DESKTOP_ICON_TMPL);
        element.querySelector('.icon img').src = `resources/icons/${icon}.gif`;
        element.querySelector('.icon-text').innerText = title;
        element.style.display = 'block';
        document.getElementById('screen').appendChild(element);
        element.addEventListener('click', (event) => _WinMainStartup());
    }

    exports.addDesktopIcon = addDesktopIcon;
    exports.addMainMenu = addMainMenu;
    exports.addMenuToWindow = addMenuToWindow;
    exports.makeDraggable = makeDraggable;
    exports.waitEvent = waitEvent;
    exports.stopWaiting = stopWaiting;
    exports.createElementFromHTML = createElementFromHTML;
    exports.setActiveWindow = setActiveWindow;
    exports.showWindow = showWindow;
    exports.showApp = showApp;
    exports.setIcon = setIcon;
    exports.moveWindow = moveWindow;
    exports.getWindowRectDimension = getWindowRectDimension;
    exports.drawImage = drawImage;
    exports.setDlgItemText = setDlgItemText;
    exports.getDlgItemText = getDlgItemText;
    exports.setCheck = setCheck;
    exports.comboBoxAddString = comboBoxAddString;
    exports.comboBoxSelect = comboBoxSelect;
    exports.getSystemMetrics = getSystemMetrics;
    exports.loadString = loadString;
    exports.loadStringResources = loadStringResources;
    exports.messageBox = messageBox;
    exports.dialogBox = dialogBox;
    exports.createWindow = createWindow;
    exports.destroyWindow = destroyWindow;
    exports.preload = preload;
    exports.eventListenerSetup = eventListenerSetup;
    exports.shutdown = shutdown;

})(window);