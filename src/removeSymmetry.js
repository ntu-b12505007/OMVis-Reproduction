const SWAP_MAP = {
    positionX: "positionY",
    positionY: "positionX",
    row: "column",
    column: "row"
};

function swapChannel(channel) {
    return SWAP_MAP[channel] || channel;
}

function getCombinationKey({ dataset, mark, channels }) {
    return `${dataset.dataset}|${mark}|${channels.exponent}|${channels.mantissa}|${channels.attribute2}`;
}

// Prioritize vertical encodings (positionY > row) with strict hierarchy: exponent > mantissa > attribute2
function getVerticalScore({ channels }) {
    const channelScore = (ch) => {
        if (ch === "positionY") return 2;
        if (ch === "row") return 1;
        return 0;
    };

    return (
        channelScore(channels.exponent) * 8 +
        channelScore(channels.mantissa) * 2 +
        channelScore(channels.attribute2) * 1
    );
}

// Remove symmetrical duplicates (336 -> 168)
export function removeSymmetricalDuplicates(viableCombinations) {
    const kept = new Map();

    for (const item of viableCombinations) {
        const key = getCombinationKey(item);
        const symKey = getCombinationKey({
            ...item,
            channels: {
                exponent: swapChannel(item.channels.exponent),
                mantissa: swapChannel(item.channels.mantissa),
                attribute2: swapChannel(item.channels.attribute2)
            }
        });

        if (!kept.has(key) && !kept.has(symKey)) {
            kept.set(key, item);
        } else if (kept.has(symKey)) {
            if (getVerticalScore(item) > getVerticalScore(kept.get(symKey))) {
                kept.delete(symKey);
                kept.set(key, item);
            }
        }
    }

    return Array.from(kept.values());
}