import { checkLayout, checkDataType, checkFaceting, checkMark, checkSeparability, checkPointSpecial, checkLineSpecial, checkAreaSpecial } from "./constraints.js";

// 9 visual channels
const channels = [
    "positionX",
    "positionY",
    "column",
    "row",
    "length",
    "area",
    "colorIntensity",
    "colorHue",
    "shape"
];

// 3 types of marks
const marks = [
    "point",
    "line",
    "area-line"
];

// 4 types of datasets
const datasets = [
    { dataset: "nominalSmall", attribute: "Category", type: "nominal" },
    { dataset: "quantitativeSmall", attribute: "LikesPerComment", type: "quantitative" },
    { dataset: "rankingSmall", attribute: "Sentiment", type: "ordinal" },
    { dataset: "datesSmall", attribute: "Date", type: "date" }
];

// Generate all one-to-one channel assignments
export function generateAssignments() {

    const combinations = [];

    // Assign exponent
    for (const exp of channels) {

        // Assign mantissa
        for (const mant of channels) {

            // Assign attribute-2
            for (const attr of channels) {

                // Each attribute must use a different channel
                if (exp === mant || exp === attr || mant === attr) {
                    continue;
                }

                combinations.push({
                    exponent: exp,
                    mantissa: mant,
                    attribute2: attr
                });
            }
        }
    }

    // Generate EplusM assignments
    const positionChannels = ["positionX", "positionY"];

    // Exponent and mantissa share the same position channel
    for (const pos of positionChannels) {

        // Attribute-2 uses one of the remaining channels
        for (const attr of channels) {

            if (attr === pos) {
                continue;
            }

            combinations.push({
                exponent: pos,
                mantissa: pos,
                attribute2: attr
            });
        }
    }
    return combinations;
}

// Generate all candidate visualization designs
export function generateAllCombinations(assignments = generateAssignments()) {

    const combinations = [];

    // For each dataset
    for (const dataset of datasets) {

        // For each mark
        for (const mark of marks) {

            // For each visual channel assignment
            for (const assignment of assignments) {

                combinations.push({
                    dataset: dataset,
                    mark: mark,
                    channels: assignment
                });

            }
        }
    }

    return combinations;
}

export function getFilteredCombinations(combinations = generateAllCombinations()) {
    return combinations
        .filter(checkLayout)
        .filter(checkDataType)
        .filter(checkFaceting)
        .filter(checkMark)
        .filter(checkPointSpecial)
        .filter(checkLineSpecial)
        .filter(checkAreaSpecial)
        .filter(checkSeparability);
}