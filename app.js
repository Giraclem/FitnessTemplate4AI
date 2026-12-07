    (function () {
      "use strict";
      const EXAMPLE = `🏋️ SÉANCE — {{Nom de la séance}}
📅 Date : {{Date}}
🎯 Objectif : {{Objectif}}

ÉCHAUFFEMENT
{{Échauffement}}

CORPS DE SÉANCE
[[EXO]]
{{Exercice 1}}
[[/EXO]]
[[EXO]]
{{Exercice 2}}
[[/EXO]]
[[EXO]]
{{Exercice 3}}
[[/EXO]]

RETOUR AU CALME
{{Retour au calme}}

📝 Notes : {{Notes}}`;
      const UPPER_BODY_TEMPLATE = {
        id: "template-upper-body-session-4",
        name: "Haut du corps #4",
        text: `**Date : {{Date}}**

[[EXO]]
**Shoulder Press**
Réglage siège : 4 visible
Poids : {{Poids Shoulder Press}}
Répétition du jour : {{Shoulder Press - série 1}} / {{Shoulder Press - série 2}} / {{Shoulder Press - série 3}}
Notes : {{Notes Shoulder Press}}
[[/EXO]]

[[EXO]]
**Lat Pulldown**
Réglage siège : —
Poids : {{Poids Lat Pulldown}}
Répétition du jour : {{Lat Pulldown - série 1}} / {{Lat Pulldown - série 2}} / {{Lat Pulldown - série 3}}
Notes : {{Notes Lat Pulldown}}
[[/EXO]]

[[EXO]]
**Chest Press**
Réglage siège : 5 au-dessus
Poids : {{Poids Chest Press}}
Répétition du jour : {{Chest Press - série 1}} / {{Chest Press - série 2}} / {{Chest Press - série 3}}
Notes : {{Notes Chest Press}}
[[/EXO]]

[[EXO]]
**Seated Row**
Réglage siège : Le plus bas possible
Poids : {{Poids Seated Row}}
Répétition du jour : {{Seated Row - série 1}} / {{Seated Row - série 2}} / {{Seated Row - série 3}}
Notes : {{Notes Seated Row}}
[[/EXO]]

[[EXO]]
**Arm Curl (Machine ou haltères)**
Réglage siège : Machine 2 | Haltères : —
Poids : {{Poids Arm Curl}}
Répétition du jour : {{Arm Curl - série 1}} / {{Arm Curl - série 2}} / {{Arm Curl - série 3}}
Notes : {{Notes Arm Curl}}
[[/EXO]]

[[EXO]]
**Extension Triceps Haltère**
Réglage siège : —
Poids : {{Poids Extension Triceps}}
Répétition du jour : {{Extension Triceps - série 1}} / {{Extension Triceps - série 2}} / {{Extension Triceps - série 3}}
Notes : {{Notes Extension Triceps}}
[[/EXO]]

[[EXO]]
**Crunch au sol**
Réglage siège : —
Poids : {{Poids Crunch au sol}}
Répétition du jour : {{Crunch au sol - série 1}} / {{Crunch au sol - série 2}} / {{Crunch au sol - série 3}}
Notes : {{Notes Crunch au sol}}
[[/EXO]]

Notes globales : {{Notes globales}}`
      };
      const UPPER_BODY_TEMPLATE_SEED_KEY = "tempo-seed-upper-body-session-4-v3";
      const TEMPLATES_KEY = "tempo-templates";
      const LEGACY_TEMPLATE_KEY = "tempo-template";
      const SESSIONS_KEY = "tempo-sessions";
      const CATEGORIES_KEY = "tempo-categories";
      const BACKUP_FORMAT = "fitness-manager-backup";
      const BACKUP_VERSION = 1;
      const DEFAULT_CATEGORIES = ["Haut du corps", "Bas du corps", "Corps complet", "Cardio", "Mobilité / récupération"];
      const templateSelect = document.getElementById("template-select");
      const templateName = document.getElementById("template-name");
      const templateText = document.getElementById("template-text");
      const completion = document.getElementById("completion");
      const toast = document.getElementById("toast");
      const saveDialog = document.getElementById("save-session-dialog");
      const sessionNameInput = document.getElementById("session-name");
      const categorySelect = document.getElementById("session-category");
      const sessionFeedbackInput = document.getElementById("session-feedback");
      const sessionDetailTemplate = document.getElementById("session-template-text");
      const sessionDetailFeedback = document.getElementById("session-detail-feedback");
      const backupFileInput = document.getElementById("backup-file");
      let templates = [];
      let categories = [];
      let fieldValues = {};
      let exerciseOrder = [];
      let completedExercises = {};
      let activeTemplateId = null;
      let activeSessionId = null;
      let editingTemplateId = null;
      let toastTimer;

      function showToast(message, isError) {
        toast.textContent = message;
        toast.classList.toggle("error", Boolean(isError));
        toast.classList.add("show");
        window.clearTimeout(toastTimer);
        toastTimer = window.setTimeout(function () { toast.classList.remove("show"); }, 2800);
      }

      function readStorage(key, fallback) {
        try {
          const value = localStorage.getItem(key);
          return value === null ? fallback : JSON.parse(value);
        } catch (error) {
          showToast("Impossible de lire les données enregistrées.", true);
          return fallback;
        }
      }

      function writeStorage(key, value) {
        try {
          localStorage.setItem(key, JSON.stringify(value));
          return true;
        } catch (error) {
          showToast("Enregistrement impossible. Vérifiez l'espace disponible de votre navigateur.", true);
          return false;
        }
      }

      function getSessions() {
        const sessions = readStorage(SESSIONS_KEY, []);
        return Array.isArray(sessions) ? sessions.filter(function (session) {
          return session && typeof session.id === "string" && typeof session.text === "string";
        }) : [];
      }

      function createBackup() {
        return {
          format: BACKUP_FORMAT,
          version: BACKUP_VERSION,
          exportedAt: new Date().toISOString(),
          templates: templates,
          sessions: getSessions(),
          categories: categories
        };
      }

      function exportBackup() {
        let objectUrl = null;
        try {
          const contents = JSON.stringify(createBackup(), null, 2);
          const file = new Blob([contents], { type: "application/json" });
          objectUrl = URL.createObjectURL(file);
          const link = document.createElement("a");
          link.href = objectUrl;
          link.download = "fitness-manager-backup-" + new Date().toISOString().slice(0, 10) + ".json";
          document.body.appendChild(link);
          link.click();
          link.remove();
          window.setTimeout(function () { URL.revokeObjectURL(objectUrl); }, 1000);
          showToast("Sauvegarde JSON exportée.");
        } catch (error) {
          if (objectUrl) URL.revokeObjectURL(objectUrl);
          showToast("Export impossible. Vérifiez que le navigateur autorise le téléchargement.", true);
        }
      }

      function isRecord(value) {
        return value !== null && typeof value === "object" && !Array.isArray(value);
      }

      function isStringRecord(value) {
        return isRecord(value) && Object.keys(value).every(function (key) {
          return typeof value[key] === "string";
        });
      }

      function isIndexArray(value) {
        return Array.isArray(value) && value.every(function (index) {
          return Number.isInteger(index) && index >= 0;
        });
      }

      function validateBackup(backup) {
        if (!isRecord(backup) || backup.format !== BACKUP_FORMAT || backup.version !== BACKUP_VERSION) {
          throw new Error("Ce fichier n’est pas une sauvegarde compatible de l’application.");
        }
        if (!Array.isArray(backup.templates) || !Array.isArray(backup.sessions) || !Array.isArray(backup.categories)) {
          throw new Error("La sauvegarde est incomplète ou mal formée.");
        }
        const validTemplates = backup.templates.every(function (template) {
          return isRecord(template) && typeof template.id === "string" && template.id.trim() &&
            typeof template.name === "string" && template.name.trim() &&
            typeof template.text === "string" && template.text.trim();
        });
        const validSessions = backup.sessions.every(function (session) {
          return isRecord(session) && typeof session.id === "string" && session.id.trim() &&
            typeof session.name === "string" && session.name.trim() &&
            typeof session.category === "string" && typeof session.date === "string" &&
            typeof session.text === "string" &&
            (session.templateId === undefined || session.templateId === null || typeof session.templateId === "string") &&
            (session.template === undefined || typeof session.template === "string") &&
            (session.values === undefined || isStringRecord(session.values)) &&
            (session.exerciseOrder === undefined || isIndexArray(session.exerciseOrder)) &&
            (session.completedExercises === undefined || isIndexArray(session.completedExercises)) &&
            (session.feedback === undefined || typeof session.feedback === "string");
        });
        const validCategories = backup.categories.every(function (category) {
          return typeof category === "string" && category.trim();
        });
        if (!validTemplates || !validSessions || !validCategories) {
          throw new Error("La sauvegarde contient des données invalides.");
        }
        const hasDuplicateIds = function (items) {
          return new Set(items.map(function (item) { return item.id; })).size !== items.length;
        };
        if (hasDuplicateIds(backup.templates) || hasDuplicateIds(backup.sessions)) {
          throw new Error("La sauvegarde contient des identifiants en double.");
        }
      }

      function mergeById(currentItems, importedItems) {
        const knownIds = new Set(currentItems.map(function (item) { return item.id; }));
        const additions = importedItems.filter(function (item) { return !knownIds.has(item.id); });
        return { items: currentItems.concat(additions), added: additions.length };
      }

      function mergeCategories(currentCategories, backup) {
        const merged = [];
        currentCategories.concat(backup.categories, backup.sessions.map(function (session) {
          return session.category;
        })).forEach(function (category) {
          const name = category.trim();
          if (name && !merged.some(function (item) { return item.toLowerCase() === name.toLowerCase(); })) {
            merged.push(name);
          }
        });
        return merged.length ? merged : DEFAULT_CATEGORIES.slice();
      }

      function persistImportedData(nextTemplates, nextSessions, nextCategories) {
        const updates = [
          [TEMPLATES_KEY, nextTemplates],
          [SESSIONS_KEY, nextSessions],
          [CATEGORIES_KEY, nextCategories]
        ];
        const originals = [];
        const written = [];
        try {
          updates.forEach(function (update) {
            originals.push([update[0], localStorage.getItem(update[0])]);
          });
          updates.forEach(function (update) {
            localStorage.setItem(update[0], JSON.stringify(update[1]));
            written.push(update[0]);
          });
          return true;
        } catch (error) {
          let rollbackFailed = false;
          written.reverse().forEach(function (key) {
            const original = originals.find(function (item) { return item[0] === key; })[1];
            try {
              if (original === null) localStorage.removeItem(key);
              else localStorage.setItem(key, original);
            } catch (rollbackError) {
              rollbackFailed = true;
            }
          });
          showToast(rollbackFailed
            ? "Import interrompu : certaines données n’ont pas pu être restaurées."
            : "Import impossible. Vérifiez l’espace disponible dans le navigateur.", true);
          return false;
        }
      }

      async function importBackup(file) {
        let backup;
        try {
          backup = JSON.parse(await file.text());
          validateBackup(backup);
        } catch (error) {
          showToast(error instanceof SyntaxError
            ? "Le fichier sélectionné ne contient pas de JSON valide."
            : error.message || "Impossible de lire ce fichier JSON.", true);
          return;
        }

        const templateMerge = mergeById(templates, backup.templates);
        const sessionMerge = mergeById(getSessions(), backup.sessions);
        const nextCategories = mergeCategories(categories, backup);
        if (!persistImportedData(templateMerge.items, sessionMerge.items, nextCategories)) return;

        templates = templateMerge.items;
        categories = nextCategories;
        showToast("Import terminé : " + templateMerge.added + " template(s) et " +
          sessionMerge.added + " séance(s) ajoutés.");
      }

      function makeId() {
        return String(Date.now()) + "-" + Math.random().toString(36).slice(2, 8);
      }

      function initializeTemplates() {
        const stored = readStorage(TEMPLATES_KEY, null);
        if (Array.isArray(stored)) {
          let changed = false;
          const validTemplates = stored.filter(function (item) {
            return item && typeof item.id === "string" && typeof item.name === "string" && typeof item.text === "string";
          });
          const updatedTemplates = validTemplates.map(function (item) {
            const text = upgradeLegacyExample(item.text);
            if (text !== item.text) changed = true;
            return text === item.text ? item : Object.assign({}, item, { text: text });
          });
          return includeSeedTemplate(updatedTemplates, changed);
        }

        const legacyText = readStorage(LEGACY_TEMPLATE_KEY, EXAMPLE);
        const sourceTexts = [typeof legacyText === "string" ? legacyText : EXAMPLE];
        getSessions().forEach(function (session) {
          if (typeof session.template === "string" && !sourceTexts.includes(session.template)) {
            sourceTexts.push(session.template);
          }
        });
        if (sourceTexts.every(function (text) { return !text.trim(); })) sourceTexts[0] = EXAMPLE;
        const migrated = sourceTexts.filter(function (text) { return text.trim(); }).map(function (text, index) {
          return { id: makeId(), name: index === 0 ? "Mon premier template" : "Template " + (index + 1), text: text };
        });
        return includeSeedTemplate(migrated, true);
      }

      function includeSeedTemplate(currentTemplates, changed) {
        const alreadySeeded = readStorage(UPPER_BODY_TEMPLATE_SEED_KEY, false);
        if (!alreadySeeded) {
          const existingIndex = currentTemplates.findIndex(function (template) {
            return template.id === UPPER_BODY_TEMPLATE.id;
          });
          const nextTemplates = existingIndex < 0
            ? currentTemplates.concat(UPPER_BODY_TEMPLATE)
            : currentTemplates.map(function (template, index) {
              return index === existingIndex ? UPPER_BODY_TEMPLATE : template;
            });
          if (writeStorage(TEMPLATES_KEY, nextTemplates)) {
            writeStorage(UPPER_BODY_TEMPLATE_SEED_KEY, true);
          }
          return nextTemplates;
        }
        if (changed) writeStorage(TEMPLATES_KEY, currentTemplates);
        return currentTemplates;
      }

      function upgradeLegacyExample(text) {
        const unmarked = `CORPS DE SÉANCE
{{Exercice 1}}
{{Exercice 2}}
{{Exercice 3}}`;
        const marked = `CORPS DE SÉANCE
[[EXO]]
{{Exercice 1}}
[[/EXO]]
[[EXO]]
{{Exercice 2}}
[[/EXO]]
[[EXO]]
{{Exercice 3}}
[[/EXO]]`;
        return text.replace(unmarked, marked);
      }

      function initializeCategories() {
        const stored = readStorage(CATEGORIES_KEY, null);
        const savedCategories = Array.isArray(stored) ? stored : [];
        const categoriesFromSessions = getSessions().map(function (session) { return session.category; });
        const unique = [];
        savedCategories.concat(categoriesFromSessions).forEach(function (category) {
          if (typeof category === "string" && category.trim() && !unique.some(function (item) { return item.toLowerCase() === category.trim().toLowerCase(); })) {
            unique.push(category.trim());
          }
        });
        if (unique.length === 0) unique.push.apply(unique, DEFAULT_CATEGORIES);
        if (!Array.isArray(stored) || unique.length !== stored.length) writeStorage(CATEGORIES_KEY, unique);
        return unique;
      }

      function getFields(text) {
        const fields = [];
        const seen = new Set();
        const pattern = /{{\s*([^{}]+?)\s*}}/g;
        let match;
        while ((match = pattern.exec(text)) !== null) {
          const name = match[1].trim();
          if (name && !seen.has(name)) {
            seen.add(name);
            fields.push(name);
          }
        }
        return fields;
      }

      function parseTemplateParts(text) {
        const parts = [];
        const pattern = /\[\[\s*EXO\s*\]\]([\s\S]*?)\[\[\s*\/EXO\s*\]\]/gi;
        let cursor = 0;
        let match;
        let exerciseIndex = 0;
        while ((match = pattern.exec(text)) !== null) {
          if (match.index > cursor) {
            parts.push({ type: "text", text: text.slice(cursor, match.index) });
          }
          const content = match[1]
            .replace(/^(?:\r\n|\n|\r)/, "")
            .replace(/(?:\r\n|\n|\r)$/, "");
          parts.push({ type: "exercise", index: exerciseIndex, text: content });
          exerciseIndex += 1;
          cursor = pattern.lastIndex;
        }
        if (cursor < text.length || parts.length === 0) {
          parts.push({ type: "text", text: text.slice(cursor) });
        }
        return parts;
      }

      function normalizeExerciseOrder(parts, order) {
        const indices = parts.filter(function (part) { return part.type === "exercise"; }).map(function (part) { return part.index; });
        const normalized = Array.isArray(order) ? order.filter(function (index, position) {
          return indices.includes(index) && order.indexOf(index) === position;
        }) : [];
        indices.forEach(function (index) {
          if (!normalized.includes(index)) normalized.push(index);
        });
        return normalized;
      }

      function interpolateFields(text) {
        return text.replace(/{{\s*([^{}]+?)\s*}}/g, function (match, rawName) {
          const name = rawName.trim();
          return Object.prototype.hasOwnProperty.call(fieldValues, name) ? fieldValues[name] : "";
        });
      }

      function setView(name) {
        document.querySelectorAll(".view").forEach(function (view) {
          view.hidden = view.id !== "view-" + name;
        });
        if (name === "new-session") renderTemplateOptions();
        if (name === "templates") renderTemplates();
        if (name === "sessions") renderSessions();
      }

      function renderTemplateOptions() {
        templateSelect.replaceChildren();
        templates.forEach(function (template) {
          const option = document.createElement("option");
          option.value = template.id;
          option.textContent = template.name;
          templateSelect.appendChild(option);
        });
        const hasTemplates = templates.length > 0;
        templateSelect.disabled = !hasTemplates;
        document.getElementById("use-template").disabled = !hasTemplates;
        document.getElementById("no-templates-hint").hidden = hasTemplates;
      }

      function startSession(template) {
        activeTemplateId = template.id;
        activeSessionId = null;
        fieldValues = {};
        const dateField = getFields(template.text).find(function (name) { return name.toLowerCase() === "date"; });
        if (dateField) fieldValues[dateField] = new Intl.DateTimeFormat("fr-FR").format(new Date());
        exerciseOrder = normalizeExerciseOrder(parseTemplateParts(template.text), []);
        completedExercises = {};
        document.getElementById("completion-heading").textContent = template.name;
        renderCompletion(template.text);
        setView("completion");
      }

      function renderCompletion(text) {
        completion.replaceChildren();
        const parts = parseTemplateParts(text);
        exerciseOrder = normalizeExerciseOrder(parts, exerciseOrder);
        const exerciseByIndex = new Map(parts.filter(function (part) {
          return part.type === "exercise";
        }).map(function (part) { return [part.index, part]; }));
        const orderedExercises = exerciseOrder.map(function (index) { return exerciseByIndex.get(index); });
        let exercisePosition = 0;

        parts.forEach(function (part) {
          if (part.type === "text") {
            appendEditableText(completion, part.text);
            return;
          }
          const exercise = orderedExercises[exercisePosition];
          completion.appendChild(renderExercise(exercise, exercisePosition, orderedExercises.length));
          exercisePosition += 1;
        });
      }

      function appendEditableText(container, text) {
        const pattern = /{{\s*([^{}]+?)\s*}}/g;
        let cursor = 0;
        let match;
        while ((match = pattern.exec(text)) !== null) {
          container.appendChild(document.createTextNode(text.slice(cursor, match.index)));
          const name = match[1].trim();
          if (name) {
            const field = document.createElement("span");
            field.className = "editable";
            field.contentEditable = "true";
            field.setAttribute("role", "textbox");
            field.setAttribute("aria-label", name);
            field.setAttribute("aria-multiline", "true");
            field.dataset.field = name;
            field.dataset.placeholder = name;
            field.textContent = fieldValues[name] || "";
            updateEmptyState(field);
            field.addEventListener("input", function () {
              fieldValues[name] = field.innerText.replace(/\r\n/g, "\n");
              updateEmptyState(field);
            });
            field.addEventListener("paste", function (event) {
              event.preventDefault();
              const clipboard = event.clipboardData || window.clipboardData;
              document.execCommand("insertText", false, clipboard.getData("text/plain"));
            });
            container.appendChild(field);
          } else {
            container.appendChild(document.createTextNode(match[0]));
          }
          cursor = pattern.lastIndex;
        }
        container.appendChild(document.createTextNode(text.slice(cursor)));
      }

      function renderExercise(exercise, position, total) {
        const card = document.createElement("article");
        card.className = "exercise-block";
        card.classList.toggle("is-complete", Boolean(completedExercises[exercise.index]));
        card.dataset.exerciseIndex = String(exercise.index);

        const header = document.createElement("div");
        header.className = "exercise-header";
        const label = document.createElement("strong");
        label.className = "exercise-label";
        label.textContent = "Exo " + (position + 1);
        const actions = document.createElement("div");
        actions.className = "exercise-actions";

        const moveUp = createButton("↑", "exercise-move", function () {
          moveExercise(exercise.index, -1);
        });
        moveUp.setAttribute("aria-label", "Déplacer l’exo " + (position + 1) + " vers le haut");
        moveUp.title = "Déplacer vers le haut";
        moveUp.disabled = position === 0;

        const moveDown = createButton("↓", "exercise-move", function () {
          moveExercise(exercise.index, 1);
        });
        moveDown.setAttribute("aria-label", "Déplacer l’exo " + (position + 1) + " vers le bas");
        moveDown.title = "Déplacer vers le bas";
        moveDown.disabled = position === total - 1;

        const complete = createButton(
          "",
          "exercise-toggle" + (completedExercises[exercise.index] ? " is-complete" : ""),
          function () {
            completedExercises[exercise.index] = !completedExercises[exercise.index];
            const isComplete = completedExercises[exercise.index];
            card.classList.toggle("is-complete", isComplete);
            complete.classList.toggle("is-complete", isComplete);
            completeIcon.textContent = isComplete ? "✓" : "○";
            completeText.textContent = isComplete ? "Terminé" : "À faire";
            complete.setAttribute("aria-pressed", String(isComplete));
            complete.setAttribute("aria-label", isComplete
              ? "Marquer l’exo " + (position + 1) + " comme à faire"
              : "Marquer l’exo " + (position + 1) + " comme terminé");
          }
        );
        const completeIcon = document.createElement("span");
        completeIcon.className = "exercise-toggle-icon";
        completeIcon.setAttribute("aria-hidden", "true");
        completeIcon.textContent = completedExercises[exercise.index] ? "✓" : "○";
        const completeText = document.createElement("span");
        completeText.className = "exercise-toggle-label";
        completeText.textContent = completedExercises[exercise.index] ? "Terminé" : "À faire";
        complete.append(completeIcon, completeText);
        complete.setAttribute("aria-pressed", String(Boolean(completedExercises[exercise.index])));
        complete.setAttribute("aria-label", completedExercises[exercise.index]
          ? "Marquer l’exo " + (position + 1) + " comme à faire"
          : "Marquer l’exo " + (position + 1) + " comme terminé");

        actions.append(moveUp, moveDown, complete);
        header.append(label, actions);
        const content = document.createElement("div");
        content.className = "exercise-content";
        appendEditableText(content, exercise.text);
        card.append(header, content);
        return card;
      }

      function moveExercise(index, direction) {
        const position = exerciseOrder.indexOf(index);
        const nextPosition = position + direction;
        if (position < 0 || nextPosition < 0 || nextPosition >= exerciseOrder.length) return;
        const nextOrder = exerciseOrder.slice();
        nextOrder.splice(position, 1);
        nextOrder.splice(nextPosition, 0, index);
        exerciseOrder = nextOrder;
        renderCompletion(getCurrentTemplateText());
      }

      function updateEmptyState(field) {
        field.dataset.empty = field.textContent.length === 0 ? "true" : "false";
      }

      function getCurrentTemplateText() {
        const template = templates.find(function (item) { return item.id === activeTemplateId; });
        if (activeSessionId) {
          const session = getSessions().find(function (item) { return item.id === activeSessionId; });
          if (session && typeof session.template === "string") return session.template;
        }
        return template ? template.text : "";
      }

      function getCompletedText() {
        const parts = parseTemplateParts(getCurrentTemplateText());
        const order = normalizeExerciseOrder(parts, exerciseOrder);
        const exerciseByIndex = new Map(parts.filter(function (part) {
          return part.type === "exercise";
        }).map(function (part) { return [part.index, part]; }));
        let exercisePosition = 0;
        return parts.map(function (part) {
          if (part.type === "text") return interpolateFields(part.text);
          const exercise = exerciseByIndex.get(order[exercisePosition]);
          const number = exercisePosition + 1;
          exercisePosition += 1;
          return "Exo " + number + " : " + interpolateFields(exercise.text);
        }).join("");
      }

      function renderTemplates() {
        const list = document.getElementById("template-list");
        list.replaceChildren();
        if (templates.length === 0) {
          list.appendChild(makeEmpty("Aucun template enregistré."));
          return;
        }
        templates.forEach(function (template) {
          const item = makeListCard(template.name, template.text);
          const actions = document.createElement("div");
          actions.className = "list-actions";
          actions.append(
            createButton("Utiliser", "button-primary", function () { startSession(template); }),
            createButton("Modifier", "button-secondary", function () { openTemplateEditor(template); }),
            createButton("Supprimer", "button-danger", function () { deleteTemplate(template.id); })
          );
          item.appendChild(actions);
          list.appendChild(item);
        });
      }

      function renderSessions() {
        const list = document.getElementById("session-list");
        const sessions = getSessions();
        list.replaceChildren();
        if (sessions.length === 0) {
          list.appendChild(makeEmpty("Aucune séance enregistrée."));
          return;
        }
        sessions.forEach(function (session) {
          const detail = [session.category || "Sans catégorie", session.date || ""].filter(Boolean).join(" · ");
          const item = makeListCard(session.name || "Séance sans titre", detail);
          const actions = document.createElement("div");
          actions.className = "list-actions";
          actions.append(
            createButton("Ouvrir", "button-primary", function () { openSession(session); }),
            createButton("Copier", "button-secondary", function () { copyText(session.text, "Séance copiée."); }),
            createButton("Supprimer", "button-danger", function () { deleteSession(session.id); })
          );
          item.appendChild(actions);
          list.appendChild(item);
        });
      }

      function makeListCard(title, detail) {
        const item = document.createElement("article");
        item.className = "card list-card";
        const info = document.createElement("div");
        info.className = "list-info";
        const name = document.createElement("strong");
        name.textContent = title;
        const description = document.createElement("p");
        description.textContent = detail.replace(/\s+/g, " ").trim();
        info.append(name, description);
        item.appendChild(info);
        return item;
      }

      function makeEmpty(message) {
        const empty = document.createElement("div");
        empty.className = "card empty";
        empty.textContent = message;
        return empty;
      }

      function createButton(label, style, handler) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "button " + style;
        button.textContent = label;
        button.addEventListener("click", handler);
        return button;
      }

      function openTemplateEditor(template) {
        editingTemplateId = template ? template.id : null;
        document.getElementById("template-editor-heading").textContent = template ? "Modifier le template" : "Nouveau template";
        templateName.value = template ? template.name : "";
        templateText.value = template ? template.text : EXAMPLE;
        setView("template-editor");
      }

      function saveTemplate() {
        const name = templateName.value.trim();
        const text = templateText.value;
        if (!name) {
          showToast("Donnez un nom au template.", true);
          templateName.focus();
          return null;
        }
        if (!text.trim()) {
          showToast("Le contenu du template ne peut pas être vide.", true);
          templateText.focus();
          return null;
        }

        const id = editingTemplateId || makeId();
        const updated = { id: id, name: name, text: text };
        const nextTemplates = templates.filter(function (item) { return item.id !== id; });
        nextTemplates.push(updated);
        if (!writeStorage(TEMPLATES_KEY, nextTemplates)) return null;
        templates = nextTemplates;
        editingTemplateId = id;
        document.getElementById("template-editor-heading").textContent = "Modifier le template";
        showToast("Template enregistré.");
        return updated;
      }

      function deleteTemplate(id) {
        const template = templates.find(function (item) { return item.id === id; });
        if (!template || !window.confirm("Supprimer ce template ? Les séances déjà enregistrées ne seront pas modifiées.")) return;
        const nextTemplates = templates.filter(function (item) { return item.id !== id; });
        if (writeStorage(TEMPLATES_KEY, nextTemplates)) {
          templates = nextTemplates;
          renderTemplates();
          showToast("Template supprimé.");
        }
      }

      function deleteSession(id) {
        const nextSessions = getSessions().filter(function (item) { return item.id !== id; });
        if (writeStorage(SESSIONS_KEY, nextSessions)) {
          renderSessions();
          showToast("Séance supprimée.");
        }
      }

      function openSession(session) {
        activeSessionId = session.id;
        document.getElementById("session-detail-heading").textContent = session.name || "Séance";
        sessionDetailTemplate.textContent = session.text;
        sessionDetailFeedback.value = typeof session.feedback === "string" ? session.feedback : "";
        setView("session-detail");
      }

      function editSession(session) {
        const template = templates.find(function (item) { return item.id === session.templateId; });
        activeTemplateId = template ? template.id : null;
        activeSessionId = session.id;
        fieldValues = session.values && typeof session.values === "object" ? session.values : {};
        const sessionTemplate = typeof session.template === "string" ? session.template : (template ? template.text : "");
        const parts = parseTemplateParts(sessionTemplate);
        exerciseOrder = normalizeExerciseOrder(parts, session.exerciseOrder);
        completedExercises = {};
        if (Array.isArray(session.completedExercises)) {
          session.completedExercises.forEach(function (index) {
            if (exerciseOrder.includes(index)) completedExercises[index] = true;
          });
        }
        document.getElementById("completion-heading").textContent = session.name || "Compléter la séance";
        renderCompletion(sessionTemplate);
        setView("completion");
      }

      function saveSession() {
        const name = sessionNameInput.value.trim();
        const category = categorySelect.value;
        if (!name) {
          showToast("Donnez un nom à la séance.", true);
          sessionNameInput.focus();
          return;
        }
        if (!category) {
          showToast("Choisissez une catégorie.", true);
          categorySelect.focus();
          return;
        }
        const text = getCompletedText();
        if (!text.trim()) {
          showToast("Ajoutez du texte au modèle avant de l'enregistrer.", true);
          return;
        }
        const sessions = getSessions();
        const existing = activeSessionId && sessions.find(function (item) { return item.id === activeSessionId; });
        const session = {
          id: existing ? existing.id : makeId(),
          name: name,
          category: category,
          date: new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" }).format(new Date()),
          templateId: activeTemplateId,
          template: getCurrentTemplateText(),
          values: fieldValues,
          exerciseOrder: exerciseOrder.slice(),
          completedExercises: exerciseOrder.filter(function (index) { return Boolean(completedExercises[index]); }),
          text: text,
          feedback: sessionFeedbackInput.value
        };
        const nextSessions = existing
          ? sessions.map(function (item) { return item.id === existing.id ? session : item; })
          : [session].concat(sessions);
        if (writeStorage(SESSIONS_KEY, nextSessions)) {
          activeSessionId = session.id;
          document.getElementById("completion-heading").textContent = session.name;
          saveDialog.close();
          setView("menu");
          showToast(existing ? "Séance mise à jour." : "Séance enregistrée.");
        }
      }

      function renderCategoryOptions(selected) {
        categorySelect.replaceChildren();
        categories.forEach(function (category) {
          const option = document.createElement("option");
          option.value = category;
          option.textContent = category;
          categorySelect.appendChild(option);
        });
        categorySelect.value = categories.includes(selected) ? selected : (categories[0] || "");
      }

      function openSaveDialog() {
        const text = getCompletedText();
        if (!text.trim()) {
          showToast("Ajoutez du texte au modèle avant de l'enregistrer.", true);
          return;
        }
        const sessions = getSessions();
        const existing = activeSessionId && sessions.find(function (item) { return item.id === activeSessionId; });
        const template = templates.find(function (item) { return item.id === activeTemplateId; });
        const date = new Intl.DateTimeFormat("fr-FR").format(new Date());
        sessionNameInput.value = existing
          ? existing.name
          : (template ? template.name : "Séance") + " - " + date;
        sessionFeedbackInput.value = existing && typeof existing.feedback === "string" ? existing.feedback : "";
        renderCategoryOptions(existing ? existing.category : "");
        document.getElementById("category-create-row").hidden = true;
        document.getElementById("new-category-name").value = "";
        saveDialog.showModal();
        sessionNameInput.focus();
        sessionNameInput.select();
      }

      function saveSessionFeedback() {
        const sessions = getSessions();
        const session = sessions.find(function (item) { return item.id === activeSessionId; });
        if (!session) {
          showToast("Séance introuvable. Le feedback n’a pas été enregistré.", true);
          return;
        }
        const nextSessions = sessions.map(function (item) {
          return item.id === activeSessionId ? Object.assign({}, item, { feedback: sessionDetailFeedback.value }) : item;
        });
        if (writeStorage(SESSIONS_KEY, nextSessions)) {
          showToast("Feedback enregistré.");
        }
      }

      function addCategory() {
        const input = document.getElementById("new-category-name");
        const name = input.value.trim();
        if (!name) {
          showToast("Saisissez un nom de catégorie.", true);
          input.focus();
          return;
        }
        const existing = categories.find(function (category) { return category.toLowerCase() === name.toLowerCase(); });
        if (existing) {
          categorySelect.value = existing;
          input.value = "";
          document.getElementById("category-create-row").hidden = true;
          return;
        }
        const nextCategories = categories.concat(name);
        if (writeStorage(CATEGORIES_KEY, nextCategories)) {
          categories = nextCategories;
          renderCategoryOptions(name);
          input.value = "";
          document.getElementById("category-create-row").hidden = true;
          showToast("Catégorie ajoutée.");
        }
      }

      async function copyText(text, successMessage) {
        if (!text || !text.trim()) {
          showToast("Rien à copier pour le moment.", true);
          return;
        }
        try {
          await navigator.clipboard.writeText(text);
          showToast(successMessage || "Texte copié.");
        } catch (error) {
          const temporary = document.createElement("textarea");
          temporary.value = text;
          temporary.setAttribute("readonly", "");
          temporary.style.position = "fixed";
          temporary.style.opacity = "0";
          document.body.appendChild(temporary);
          temporary.select();
          const copied = document.execCommand("copy");
          temporary.remove();
          if (copied) showToast(successMessage || "Texte copié.");
          else showToast("Copie impossible. Sélectionnez et copiez le texte manuellement.", true);
        }
      }

      function startNewSession() {
        renderTemplateOptions();
        setView("new-session");
      }

      document.getElementById("menu-new-session").addEventListener("click", startNewSession);
      document.getElementById("menu-templates").addEventListener("click", function () { setView("templates"); });
      document.getElementById("menu-sessions").addEventListener("click", function () { setView("sessions"); });
      document.getElementById("export-backup").addEventListener("click", exportBackup);
      document.getElementById("import-backup").addEventListener("click", function () { backupFileInput.click(); });
      backupFileInput.addEventListener("change", function () {
        const file = backupFileInput.files && backupFileInput.files[0];
        backupFileInput.value = "";
        if (file) importBackup(file);
      });
      document.getElementById("session-detail-back").addEventListener("click", function () { setView("sessions"); });
      document.getElementById("edit-session").addEventListener("click", function () {
        const session = getSessions().find(function (item) { return item.id === activeSessionId; });
        if (session) editSession(session);
        else showToast("Séance introuvable.", true);
      });
      document.getElementById("copy-session-template").addEventListener("click", function () {
        copyText(sessionDetailTemplate.textContent, "Template copié.");
      });
      document.getElementById("copy-session-feedback").addEventListener("click", function () {
        copyText(sessionDetailFeedback.value, "Feedback copié.");
      });
      document.getElementById("save-session-feedback").addEventListener("click", saveSessionFeedback);
      document.querySelectorAll("[data-menu]").forEach(function (button) {
        button.addEventListener("click", function () { setView("menu"); });
      });
      document.getElementById("use-template").addEventListener("click", function () {
        const template = templates.find(function (item) { return item.id === templateSelect.value; });
        if (template) startSession(template);
      });
      document.getElementById("create-template-from-new").addEventListener("click", function () { openTemplateEditor(null); });
      document.getElementById("create-template").addEventListener("click", function () { openTemplateEditor(null); });
      document.getElementById("save-template").addEventListener("click", function () {
        if (saveTemplate()) setView("templates");
      });
      document.getElementById("save-template-and-use").addEventListener("click", function () {
        const template = saveTemplate();
        if (template) startSession(template);
      });
      document.getElementById("save-session").addEventListener("click", openSaveDialog);
      document.getElementById("save-session-form").addEventListener("submit", function (event) {
        event.preventDefault();
        saveSession();
      });
      document.getElementById("cancel-save").addEventListener("click", function () { saveDialog.close(); });
      document.getElementById("show-create-category").addEventListener("click", function () {
        const row = document.getElementById("category-create-row");
        row.hidden = !row.hidden;
        if (!row.hidden) document.getElementById("new-category-name").focus();
      });
      document.getElementById("add-category").addEventListener("click", addCategory);
      document.getElementById("new-category-name").addEventListener("keydown", function (event) {
        if (event.key === "Enter") {
          event.preventDefault();
          addCategory();
        }
      });
      document.getElementById("copy-session").addEventListener("click", function () { copyText(getCompletedText(), "Séance copiée."); });

      templates = initializeTemplates();
      categories = initializeCategories();
      setView("menu");
    }());
