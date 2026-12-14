// src/main.js
import { getFilteredCombinations } from "./generateCombinations.js";
import { removeSymmetricalDuplicates } from "./removeSymmetry.js";
import { loadAllDatasets } from "./loadParquet.js";
import { renderOMVisPlot } from "./renderPlot.js";

const CHANNEL_LABELS = {
    positionX: "Position X",
    positionY: "Position Y",
    column: "Column",
    row: "Row",
    length: "Length",
    area: "Area",
    colorIntensity: "Color Intensity",
    colorHue: "Color Hue",
    shape: "Shape"
};

const MARK_LABELS = {
    point: "Point",
    line: "Line",
    "area-line": "Area"
};

// 1. Generate 336 viable designs and filter down to 168 non-symmetrical designs
const viable336 = getFilteredCombinations();
const designs168 = removeSymmetricalDuplicates(viable336);

let loadedDatasets = null;

const filters = {
    dataset: "all",
    mark: "all",
    channel: "all",
    scale: "all"
};

function downloadCardSVG(svgElement, filename) {
    if (!svgElement) return;
    const serializer = new XMLSerializer();
    const source = serializer.serializeToString(svgElement);
    const blob = new Blob([source], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
}

function renderGallery() {
    const container = document.getElementById("gallery-container");
    const countBadge = document.getElementById("result-count");

    if (!loadedDatasets) {
        container.innerHTML = `<div class="empty-state">Loading Parquet datasets...</div>`;
        return;
    }

    const datasetPool = filters.dataset === "all" ? designs168 : designs168.filter(
        (c) => c.dataset.dataset === filters.dataset
    );

    const filtered = datasetPool.filter((c) => {
        if (filters.mark !== "all" && c.mark !== filters.mark) {
            return false;
        }
        if (filters.channel !== "all") {
            const { exponent, mantissa, attribute2 } = c.channels;
            if (
                exponent !== filters.channel &&
                mantissa !== filters.channel &&
                attribute2 !== filters.channel
            ) {
                return false;
            }
        }
        const isEplusM = c.channels.exponent === c.channels.mantissa;
        if (filters.scale === "eplusm" && !isEplusM) return false;
        if (filters.scale === "separated" && isEplusM) return false;

        return true;
    });

    countBadge.textContent = filtered.length === datasetPool.length ? `${filtered.length} designs` : `${filtered.length} of ${datasetPool.length} designs`;
    container.innerHTML = "";

    if (filtered.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                No non-symmetrical designs match the selected filter combination.
            </div>
        `;
        return;
    }

    filtered.forEach((combo, idx) => {
        const { mark, channels, dataset } = combo;
        const rows = loadedDatasets[dataset.dataset];
        const isEplusM = channels.exponent === channels.mantissa;

        const card = document.createElement("article");
        card.className = "vis-card";

        const header = document.createElement("div");
        header.className = "card-header";

        const title = document.createElement("span");
        title.className = "card-title";
        title.textContent = `#${idx + 1} — ${MARK_LABELS[mark] || mark}`;

        const dlBtn = document.createElement("button");
        dlBtn.type = "button";
        dlBtn.textContent = "SVG";
        dlBtn.title = "Download SVG";

        header.appendChild(title);
        header.appendChild(dlBtn);

        const tags = document.createElement("div");
        tags.className = "card-tags";

        if (isEplusM) {
            tags.innerHTML = `
                <span class="tag mark-tag">Mark: ${MARK_LABELS[mark]}</span>
                <span class="tag eplusm-tag">EplusM &rarr; ${CHANNEL_LABELS[channels.exponent]}</span>
                <span class="tag">${dataset.attribute} &rarr; ${CHANNEL_LABELS[channels.attribute2]}</span>
            `;
        } else {
            tags.innerHTML = `
                <span class="tag mark-tag">Mark: ${MARK_LABELS[mark]}</span>
                <span class="tag">Exponent &rarr; ${CHANNEL_LABELS[channels.exponent]}</span>
                <span class="tag">Mantissa &rarr; ${CHANNEL_LABELS[channels.mantissa]}</span>
                <span class="tag">${dataset.attribute} &rarr; ${CHANNEL_LABELS[channels.attribute2]}</span>
            `;
        }

        const svgWrapper = document.createElement("div");
        svgWrapper.className = "svg-wrapper";

        const plotSvg = renderOMVisPlot(combo, rows, {
            width: 520,
            height: 360
        });
        svgWrapper.appendChild(plotSvg);

        dlBtn.addEventListener("click", () => {
            downloadCardSVG(
                plotSvg,
                `omvis-${dataset.dataset}-${mark}-${idx + 1}.svg`
            );
        });

        card.appendChild(header);
        card.appendChild(tags);
        card.appendChild(svgWrapper);
        container.appendChild(card);
    });
}

document.getElementById("filter-dataset").addEventListener("change", (e) => {
    filters.dataset = e.target.value;
    renderGallery();
});

document.getElementById("filter-mark").addEventListener("change", (e) => {
    filters.mark = e.target.value;
    renderGallery();
});

document.getElementById("filter-channel").addEventListener("change", (e) => {
    filters.channel = e.target.value;
    renderGallery();
});

document.getElementById("filter-scale").addEventListener("change", (e) => {
    filters.scale = e.target.value;
    renderGallery();
});

document.getElementById("reset-btn").addEventListener("click", () => {
    filters.mark = "all";
    filters.channel = "all";
    filters.scale = "all";
    document.getElementById("filter-mark").value = "all";
    document.getElementById("filter-channel").value = "all";
    document.getElementById("filter-scale").value = "all";
    renderGallery();
});

async function init() {
    try {
        loadedDatasets = await loadAllDatasets(`${import.meta.env.BASE_URL}data`);
        renderGallery();
    } catch (err) {
        console.error(err);
        document.getElementById("gallery-container").innerHTML = `
            <div class="empty-state">Error loading Parquet datasets: ${err.message}</div>
        `;
    }
}

init();