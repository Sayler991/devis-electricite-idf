(() => {
  const SUPABASE_URL = "https://rvreusugrtiubqtafgbk.supabase.co";
  const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_rTrEZB4mivU7kr9IwabvBQ_Q31CFt_1";
  const ENDPOINT = SUPABASE_URL + "/rest/v1/devis_electricite_idf";

  const WORK_OPTIONS = {
    electricite: [
      "Mise aux normes NF C 15-100 / Mise en sécurité",
      "Remplacement ou ajout de tableau électrique",
      "Dépannage électrique / Recherche de panne",
      "Rénovation électrique complète (appartement / maison)",
      "Installation borne de recharge véhicule électrique (IRVE)",
      "Installation prises, interrupteurs, éclairage",
      "Installation électrique local professionnel / bureau",
      "Chauffage électrique / VMC / Domotique",
      "Autre travaux d'électricité"
    ],
    plomberie: [
      "Recherche et réparation de fuite d'eau",
      "Remplacement chauffe-eau / ballon d'eau chaude",
      "Installation ou remplacement robinetterie / sanitaires",
      "Débouchage canalisation / dépannage plomberie",
      "Rénovation plomberie salle de bain / cuisine",
      "Autre travaux de plomberie"
    ]
  };

  function initDevisForm(form) {
    const metierInput = form.querySelector('input[name="metier"]');
    const typeSelect = form.querySelector('select[name="type_travaux"]');
    const tradeButtons = form.querySelectorAll(".trade-btn");
    const statusBox = form.querySelector(".form-status");
    const submitBtn = form.querySelector('button[type="submit"]');

    function setTrade(trade) {
      const safeTrade = trade === "plomberie" ? "plomberie" : "electricite";
      if (metierInput) metierInput.value = safeTrade;
      tradeButtons.forEach((btn) => {
        const active = btn.dataset.trade === safeTrade;
        btn.classList.toggle("active", active);
        btn.setAttribute("aria-pressed", String(active));
      });
      if (typeSelect) {
        const opts = WORK_OPTIONS[safeTrade];
        typeSelect.innerHTML = '<option value="">Sélectionnez le type de travaux...</option>' +
          opts.map((label) => '<option value="' + label.replace(/"/g, "&quot;") + '">' + label + "</option>").join("");
      }
    }

    tradeButtons.forEach((btn) => {
      btn.addEventListener("click", () => setTrade(btn.dataset.trade));
    });

    const params = new URLSearchParams(window.location.search);
    const initialTrade = params.get("metier") === "plomberie" ? "plomberie" : "electricite";
    setTrade(initialTrade);

    const prefillType = params.get("type");
    if (prefillType && typeSelect) {
      const match = Array.from(typeSelect.options).find((o) =>
        o.value.toLowerCase().includes(prefillType.toLowerCase())
      );
      if (match) typeSelect.value = match.value;
    }

    function showStatus(kind, msg) {
      if (!statusBox) return;
      statusBox.className = "form-status " + kind;
      statusBox.textContent = msg;
      statusBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (statusBox) {
        statusBox.className = "form-status";
        statusBox.textContent = "";
      }

      const hp = form.querySelector('input[name="website"]');
      if (hp && hp.value.trim() !== "") {
        showStatus("success", "Votre demande a bien été enregistrée.");
        form.reset();
        setTrade("electricite");
        return;
      }

      const data = new FormData(form);
      const payload = {
        metier: String(data.get("metier") || "electricite").trim(),
        type_travaux: String(data.get("type_travaux") || "").trim(),
        description: String(data.get("description") || "").trim(),
        ville_ou_cp: String(data.get("ville_ou_cp") || "").trim(),
        delai_souhaite: String(data.get("delai_souhaite") || "").trim(),
        nom: String(data.get("nom") || "").trim(),
        telephone: String(data.get("telephone") || "").trim(),
        email: String(data.get("email") || "").trim(),
        consentement: data.get("consentement") === "on",
        source_url: window.location.href
      };

      if (!payload.type_travaux) {
        showStatus("error", "Merci de choisir un type de travaux.");
        return;
      }
      if (payload.description.length < 5) {
        showStatus("error", "Merci de décrire brièvement votre besoin (au moins quelques mots).");
        return;
      }
      if (payload.ville_ou_cp.length < 2) {
        showStatus("error", "Merci d'indiquer votre ville ou code postal en Île-de-France.");
        return;
      }
      if (!payload.delai_souhaite) {
        showStatus("error", "Merci d'indiquer le délai souhaité.");
        return;
      }
      if (payload.nom.length < 2) {
        showStatus("error", "Merci d'indiquer votre nom.");
        return;
      }
      if (payload.telephone.replace(/[^0-9+]/g, "").length < 8) {
        showStatus("error", "Merci d'indiquer un numéro de téléphone valide.");
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) {
        showStatus("error", "Merci d'indiquer une adresse e-mail valide.");
        return;
      }
      if (!payload.consentement) {
        showStatus("error", "Merci de cocher la case de consentement pour pouvoir être recontacté.");
        return;
      }

      const originalText = submitBtn ? submitBtn.textContent : "";
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Envoi en cours...";
      }

      try {
        const res = await fetch(ENDPOINT, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "apikey": SUPABASE_PUBLISHABLE_KEY,
            "Authorization": "Bearer " + SUPABASE_PUBLISHABLE_KEY,
            "Prefer": "return=minimal"
          },
          body: JSON.stringify(payload)
        });

        if (!res.ok) {
          throw new Error("HTTP " + res.status);
        }

        showStatus(
          "success",
          "Merci " + payload.nom + " ! Votre demande de devis a bien été enregistrée. Elle sera étudiée rapidement afin de vous mettre en relation avec un artisan adapté en Île-de-France."
        );
        form.reset();
        setTrade(payload.metier);
      } catch (err) {
        showStatus(
          "error",
          "Une erreur est survenue lors de l'enregistrement de votre demande. Vérifiez votre connexion Internet et réessayez dans un instant."
        );
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = originalText;
        }
      }
    });
  }

  document.querySelectorAll("form.devis-form").forEach(initDevisForm);
})();
