function animateCounter(element, target, duration, label) {
  let startTime = null;

  function updateCounter(timestamp) {
    if (!startTime) {
      startTime = timestamp;
    }

    const progress = timestamp - startTime;
    const currentValue = Math.min((progress / duration) * target, target);
    element.textContent = Math.floor(currentValue) + label;

    if (progress < duration) {
      requestAnimationFrame(updateCounter);
    } else {
      element.textContent = target + label;
    }
  }

  requestAnimationFrame(updateCounter);
}

document.addEventListener("DOMContentLoaded", () => {
  const counters = document.querySelectorAll(".counter");

  if (counters.length) {
    const counterObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) {
            return;
          }

          const target = parseInt(entry.target.dataset.target || "0", 10);
          const label = entry.target.dataset.label || "";
          animateCounter(entry.target, target, 1800, label);
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.45 }
    );

    counters.forEach((counter) => counterObserver.observe(counter));
  }

  const sections = document.querySelectorAll("section");
  const navLinks = document.querySelectorAll(".nav-link");

  if (sections.length) {
    const sectionObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
          }
        });
      },
      {
        threshold: 0.15,
        rootMargin: "0px 0px -40px 0px",
      }
    );

    sections.forEach((section) => sectionObserver.observe(section));
  }

  navLinks.forEach((link) => {
    link.addEventListener("click", () => {
      navLinks.forEach((item) => item.classList.remove("active"));
      link.classList.add("active");
    });
  });

  const sectionIds = ["home", "about-us", "experience", "portfolio", "get-in-touch"];
  const observedTargets = sectionIds
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  if (observedTargets.length && navLinks.length) {
    const navObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) {
            return;
          }

          const id = entry.target.getAttribute("id");
          navLinks.forEach((link) => {
            const isMatch = link.getAttribute("href") === `#${id}`;
            link.classList.toggle("active", isMatch);
          });
        });
      },
      {
        threshold: 0.45,
        rootMargin: "-15% 0px -45% 0px",
      }
    );

    observedTargets.forEach((target) => navObserver.observe(target));
  }

  const projectToggles = document.querySelectorAll(".project-toggle");
  const projectDetails = document.querySelectorAll(".project-detail");

  projectToggles.forEach((button) => {
    const selector = button.getAttribute("data-bs-target");
    const target = selector ? document.querySelector(selector) : null;
    const label = button.querySelector(".project-toggle-text");

    if (!target || !label) {
      return;
    }

    const openLabel = button.dataset.openLabel || "Know More";
    const closeLabel = button.dataset.closeLabel || "Hide Details";

    target.addEventListener("show.bs.collapse", () => {
      projectDetails.forEach((detail) => {
        if (detail !== target && detail.classList.contains("show")) {
          window.bootstrap.Collapse.getOrCreateInstance(detail).hide();
        }
      });

      projectToggles.forEach((toggleButton) => {
        if (toggleButton !== button) {
          const toggleLabel = toggleButton.querySelector(".project-toggle-text");
          if (toggleLabel) {
            toggleLabel.textContent = toggleButton.dataset.openLabel || "Know More";
          }
        }
      });

      label.textContent = closeLabel;
    });

    target.addEventListener("hide.bs.collapse", () => {
      label.textContent = openLabel;
    });
  });
});
