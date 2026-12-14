// Supported data types for each visual channel
const channelTypes = {
    positionX: ["nominal", "ordinal", "quantitative", "date"],
    positionY: ["nominal", "ordinal", "quantitative", "date"],
    column: ["nominal", "ordinal", "quantitative", "date"],
    row: ["nominal", "ordinal", "quantitative", "date"],
    length: ["quantitative"],
    area: ["quantitative"],
    colorIntensity: ["ordinal", "quantitative"],
    colorHue: ["nominal"],
    shape: ["nominal"]
};

export function checkLayout(combination) {

    const usedChannels = Object.values(
        combination.channels
    );

    return (
        usedChannels.includes("positionX") ||
        usedChannels.includes("positionY")
    );
}

export function checkDataType(combination) {

    const { dataset, channels } = combination;

    // Exponent and mantissa are quantitative
    if (!channelTypes[channels.exponent].includes("quantitative")) {
        return false;
    }

    if (!channelTypes[channels.mantissa].includes("quantitative")) {
        return false;
    }

    // Attribute-2 depends on the dataset type
    if (!channelTypes[channels.attribute2].includes(dataset.type)) {
        return false;
    }

    return true;
}

export function checkFaceting(combination) {

    const { dataset, channels } = combination;
    const { exponent, mantissa, attribute2 } = channels;

    const facetChannels = ["row", "column"];

    // Mantissa cannot use Row or Column
    if (facetChannels.includes(mantissa)) {
        return false;
    }

    // Attribute-2 does not use faceting by default
    if (facetChannels.includes(attribute2)) {

        // Exception:
        // Nominal attribute-2 and exponent use Row and Column
        const nominalException =
            dataset.type === "nominal" &&
            facetChannels.includes(exponent) &&
            exponent !== attribute2;

        if (!nominalException) {
            return false;
        }
    }

    return true;
}

export function checkMark(combination) {

    const { dataset, mark, channels } = combination;

    const usedChannels = Object.values(channels);

    // Point mark
    if (mark === "point") {
        return true;
    }

    // Line mark
    if (mark === "line") {

        if (dataset.type === "quantitative") {
            return false;
        }

        if (usedChannels.includes("area") ||
            usedChannels.includes("shape")) {
            return false;
        }
    }

    // Area-line mark
    if (mark === "area-line") {

        if (dataset.type !== "date") {
            return false;
        }

        if (usedChannels.includes("area") ||
            usedChannels.includes("length") ||
            usedChannels.includes("shape")) {
            return false;
        }
    }

    return true;
}

export function checkSeparability(combination) {

    const { channels } = combination;

    const usedChannels = Object.values(channels);

    // Shape and Length cannot be used together
    if (
        usedChannels.includes("shape") &&
        usedChannels.includes("length")
    ) {
        return false;
    }

    // Color Hue and Color Intensity cannot be used together
    if (
        usedChannels.includes("colorHue") &&
        usedChannels.includes("colorIntensity")
    ) {
        return false;
    }

    return true;
}

// Point mark special constraints
export function checkPointSpecial(combination) {
    const { mark, channels } = combination;

    if (mark !== "point") {
        return true;
    }

    const usedChannels = Object.values(channels);
    const hasFacet =
        usedChannels.includes("row") || usedChannels.includes("column");

    // Point using Area cannot be combined with Row or Column faceting
    if (usedChannels.includes("area") && hasFacet) {
        return false;
    }

    return true;
}

// Line mark special constraints
export function checkLineSpecial(combination) {
    const { dataset, mark, channels } = combination;

    if (mark !== "line") {
        return true;
    }

    const { exponent, mantissa, attribute2 } = channels;

    // Date on X or Y (Rect mark) cannot be combined with Length
    if (
        dataset.type === "date" &&
        ["positionX", "positionY"].includes(attribute2) &&
        [exponent, mantissa].includes("length")
    ) {
        return false;
    }

    // Bar or Rect mark requires at least one OMV component on a geometric channel
    const geometricChannels = ["positionX", "positionY", "length"];
    const hasOmvGeometry =
        geometricChannels.includes(exponent) ||
        geometricChannels.includes(mantissa);

    if (!hasOmvGeometry) {
        return false;
    }

    return true;
}

// Area-line mark special constraints
export function checkAreaSpecial(combination) {
    const { mark, channels } = combination;

    if (mark !== "area-line") {
        return true;
    }

    const usedChannels = Object.values(channels);

    // Area mark cannot be combined with Row or Column faceting
    if (usedChannels.includes("row") || usedChannels.includes("column")) {
        return false;
    }

    return true;
}