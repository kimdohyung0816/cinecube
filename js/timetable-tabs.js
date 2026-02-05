// js/timetable-tabs.js
document.addEventListener("DOMContentLoaded", () => {
    const tabs = document.querySelectorAll(".tt-tab");
    if (!tabs.length) return;

    const path = (location.pathname || "").split("/").pop() || "";
    const isByMovie = path.includes("timetable-by-movie");
    const active = isByMovie ? "byMovie" : "byDate";

    tabs.forEach((a) => {
        const key = a.dataset.tab;
        a.classList.toggle("is-active", key === active);
        a.setAttribute("aria-current", key === active ? "page" : "false");
    });
});
