import * as Plot from "@observablehq/plot";

const SENTIMENT_ORDER = [
    "1-Very Negative",
    "2-Negative",
    "3-Partially Negative",
    "4-Neutral",
    "5-Partially Positive",
    "6-Positive",
    "7-Very Positive"
];

// Format integer exponent e as 10^e (e.g., 4 -> "10,000")
function formatExponentTick(e) {
    return Math.pow(10, e).toLocaleString("en-US");
}

// Format EplusM ticks: show 10^e at integers and 5 * 10^e at midpoints
function formatEplusMTick(sVal) {
    const e = Math.floor(sVal + 1e-9);
    const frac = sVal - e;

    if (Math.abs(frac) < 1e-6) {
        return Math.pow(10, e).toLocaleString("en-US");
    }
    if (Math.abs(frac - 0.5) < 1e-6) {
        return (5 * Math.pow(10, e)).toLocaleString("en-US");
    }
    return "";
}

// Generate major (integer exponents) and minor (mantissa = 2.5, 5, 7.5) ticks
function getEplusMTicks(minExp, maxExp) {
    const major = [];
    const minor = [];

    for (let e = minExp; e <= maxExp; e++) {
        major.push(e);
        if (e < maxExp) {
            minor.push(e + (2.5 - 1) / 9);
            minor.push(e + 0.5);
            minor.push(e + (7.5 - 1) / 9);
        }
    }

    return { major, minor };
}

// Map attribute-keyed channels to Plot field names
function resolveChannelFields(dataset, channels) {
    const fieldByChannel = {
        positionX: null,
        positionY: null,
        column: null,
        row: null,
        length: null,
        area: null,
        colorIntensity: null,
        colorHue: null,
        shape: null
    };

    fieldByChannel[channels.attribute2] = dataset.attribute;

    if (channels.exponent === channels.mantissa) {
        fieldByChannel[channels.exponent] = "eplusm";
    } else {
        fieldByChannel[channels.exponent] = "exponent";
        fieldByChannel[channels.mantissa] = "mantissa";
    }

    return fieldByChannel;
}

// Format internal field names into capitalized display labels
function formatFieldLabel(field) {
    if (!field) return "";
    if (field === "exponent") return "Exponent";
    if (field === "mantissa") return "Mantissa";
    if (field === "eplusm") return "EplusM";
    return field;
}

// Build axis scale options based on bound field
function buildAxisScale(field, minExp, maxExp, label, axis = "y") {
    if (!field) return { axis: null };

    if (field === "eplusm") {
        const { major } = getEplusMTicks(minExp, maxExp);
        return {
            label,
            domain: [minExp, maxExp + 1],
            ticks: major,
            tickFormat: formatEplusMTick
        };
    }

    if (field === "exponent") {
        const ticks = [];
        for (let e = minExp; e <= maxExp; e++) ticks.push(e);
        return {
            label,
            domain: [minExp - 0.3, maxExp + 0.3],
            ticks,
            tickFormat: formatExponentTick
        };
    }

    if (field === "mantissa") {
        return {
            label,
            domain: [0, 10],
            ticks: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
        };
    }

    if (field === "Sentiment") {
        return {
            label,
            domain: SENTIMENT_ORDER,
            ...(axis === "x" ? { tickRotate: -35 } : {})
        };
    }

    if (field === "Category") {
        return {
            label,
            ...(axis === "x" ? { tickRotate: -35 } : {})
        };
    }

    return { label };
}

// Render a single OMVis design into an Observable Plot SVG element
export function renderOMVisPlot(combination, rows, options = {}) {
    const { dataset, mark, channels } = combination;
    const { width = 640, height = 420 } = options;

    const fields = resolveChannelFields(dataset, channels);
    const exponents = rows.map((d) => d.exponent);
    const minExp = Math.min(...exponents);
    const maxExp = Math.max(...exponents);

    // Dynamically expand dimensions and margins when Column/Row facets are active
    const colCount = fields.column ? new Set(rows.map((d) => d[fields.column])).size : 0;
    const rowCount = fields.row ? new Set(rows.map((d) => d[fields.row])).size : 0;

    const isTextLeft =
        fields.positionY === "Category" ||
        fields.positionY === "Sentiment" ||
        fields.row === "Category" ||
        fields.row === "Sentiment";
    const isLongNumOrDateLeft =
        fields.positionY === "exponent" ||
        fields.positionY === "eplusm" ||
        fields.positionY === "Date" ||
        fields.row === "exponent";
    const isTextX = fields.positionX === "Category" || fields.positionX === "Sentiment";

    const isTextRight =
        fields.row === "Category" ||
        fields.row === "Sentiment";
    const isLongNumRight =
        fields.row === "exponent";

    // Fixed 12px typography across all 168 charts for consistent visual hierarchy
    const computedMarginLeft = isTextLeft ? 165 : (isLongNumOrDateLeft ? 150 : (isTextX ? 115 : 95));
    const computedMarginRight = fields.row ? (isTextRight ? 165 : (isLongNumRight ? 150 : 95)) : 35;
    const computedMarginTop = fields.column ? 45 : 25;
    const computedMarginBottom = isTextX ? 115 : 55;

    const extraHorizontal = (computedMarginLeft - 75) + (computedMarginRight - 35);
    // Keep column width compact (72px/col) so 7-column charts stay close to standard width (~750px)
    const computedWidth = fields.column
        ? Math.max(width + extraHorizontal, colCount * 85 + 120 + extraHorizontal)
        : width + extraHorizontal;
    const computedHeight =
        (fields.row ? Math.max(height, rowCount * 105 + 110) : height) +
        (isTextX ? 60 : 0);
    const marks = [];

    // 1. Add EplusM reference gridlines (thick black at 10^e, thin grey at 2.5, 5, 7.5)
    if (fields.positionY === "eplusm") {
        const { major, minor } = getEplusMTicks(minExp, maxExp);
        marks.push(
            Plot.ruleY(minor, { stroke: "#d9d9d9", strokeWidth: 0.7 }),
            Plot.ruleY(major, { stroke: "#111111", strokeWidth: 1.3 })
        );
    }
    if (fields.positionX === "eplusm") {
        const { major, minor } = getEplusMTicks(minExp, maxExp);
        marks.push(
            Plot.ruleX(minor, { stroke: "#d9d9d9", strokeWidth: 0.7 }),
            Plot.ruleX(major, { stroke: "#111111", strokeWidth: 1.3 })
        );
    }

    const colorField = fields.colorHue || fields.colorIntensity || undefined;
    const defaultFill = "#c5c6db";
    const defaultStroke = "#1f2348";

    // 2. Construct geometric mark according to Section 3.2
    if (mark === "point") {
        if (fields.length) {
            const sortedByLen = [...rows].sort(
                (a, b) => (Number(b[fields.length]) || 0) - (Number(a[fields.length]) || 0)
            );
            const maxLen = Math.max(...rows.map((d) => Number(d[fields.length]) || 0)) || 1;

            // Point + Length renders as centered proportional glyph rects (matching author's ID:103 style)
            if (fields.positionY && !fields.positionX) {
                marks.push(
                    Plot.rect(
                        sortedByLen,
                        Plot.dodgeX("middle", {
                            y: fields.positionY,
                            r: (d) => 2 + ((Number(d[fields.length]) || 0) / maxLen) * 20,
                            height: 6,
                            dy: -3,
                            fx: fields.column || undefined,
                            fy: fields.row || undefined,
                            fill: colorField || defaultFill,
                            stroke: defaultStroke,
                            strokeWidth: 1.2
                        })
                    )
                );
            } else if (fields.positionX && !fields.positionY) {
                marks.push(
                    Plot.rect(
                        sortedByLen,
                        Plot.dodgeY("middle", {
                            x: fields.positionX,
                            r: (d) => 2 + ((Number(d[fields.length]) || 0) / maxLen) * 20,
                            width: 6,
                            dx: -3,
                            fx: fields.column || undefined,
                            fy: fields.row || undefined,
                            fill: colorField || defaultFill,
                            stroke: defaultStroke,
                            strokeWidth: 1.2
                        })
                    )
                );
            } else {
                // Both X and Y occupied -> vertical rule segment proportional to normalized length
                const span = fields.positionY === "exponent" ? 0.6 : 0.45;
                marks.push(
                    Plot.ruleX(sortedByLen, {
                        x: fields.positionX,
                        y1: fields.positionY,
                        y2: (d) => d[fields.positionY] + ((Number(d[fields.length]) || 0) / maxLen) * span,
                        fx: fields.column || undefined,
                        fy: fields.row || undefined,
                        stroke: colorField || defaultStroke,
                        strokeWidth: 3
                    })
                );
            }
        } else {
            // Standard Dot mark
            marks.push(
                Plot.dot(rows, {
                    x: fields.positionX || undefined,
                    y: fields.positionY || undefined,
                    fx: fields.column || undefined,
                    fy: fields.row || undefined,
                    r: fields.area || 6,
                    fill: colorField || defaultFill,
                    stroke: colorField || defaultStroke,
                    strokeWidth: 1.8,
                    fillOpacity: 1,
                    symbol: fields.shape || "circle"
                })
            );
        }
    } else if (mark === "line") {
        if (dataset.type === "date") {
            // Temporal Line mark renders as Rect (1-day interval)
            const oneDayMs = 24 * 60 * 60 * 1000;
            if (fields.positionX === "Date") {
                const baselineY =
                    fields.positionY === "eplusm"
                        ? minExp
                        : fields.positionY === "exponent"
                        ? minExp - 0.3
                        : 0;
                marks.push(
                    Plot.rectY(rows, {
                        x1: (d) => d.Date,
                        x2: (d) => new Date(d.Date.getTime() + oneDayMs),
                        y1: baselineY,
                        y2: fields.positionY,
                        fx: fields.column || undefined,
                        fy: fields.row || undefined,
                        fill: colorField || defaultFill,
                        stroke: colorField ? undefined : defaultStroke,
                        strokeWidth: 1.2
                    })
                );
            } else {
                const baselineX =
                    fields.positionX === "eplusm"
                        ? minExp
                        : fields.positionX === "exponent"
                        ? minExp - 0.3
                        : 0;
                marks.push(
                    Plot.rectX(rows, {
                        y1: (d) => d.Date,
                        y2: (d) => new Date(d.Date.getTime() + oneDayMs),
                        x1: baselineX,
                        x2: fields.positionX,
                        fx: fields.column || undefined,
                        fy: fields.row || undefined,
                        fill: colorField || defaultFill,
                        stroke: colorField ? undefined : defaultStroke,
                        strokeWidth: 1.2
                    })
                );
            }
        } else if (fields.length) {
            const sortedByLen = [...rows].sort(
                (a, b) => (Number(b[fields.length]) || 0) - (Number(a[fields.length]) || 0)
            );
            const maxLen = Math.max(...rows.map((d) => Number(d[fields.length]) || 0)) || 1;

            if (fields.positionY && !fields.positionX) {
                // Y 軸定位、X 軸未佔用 -> 水平線段長度表示 Length（如 #40: Exponent -> Y, Mantissa -> Length）
                marks.push(
                    Plot.ruleY(sortedByLen, {
                        y: fields.positionY,
                        x1: 0,
                        x2: fields.length,
                        fx: fields.column || undefined,
                        fy: fields.row || undefined,
                        stroke: colorField || defaultStroke,
                        strokeWidth: 4
                    })
                );
            } else if (fields.positionX && !fields.positionY) {
                // X 軸定位、Y 軸未佔用 -> 垂直線段長度表示 Length
                marks.push(
                    Plot.ruleX(sortedByLen, {
                        x: fields.positionX,
                        y1: 0,
                        y2: fields.length,
                        fx: fields.column || undefined,
                        fy: fields.row || undefined,
                        stroke: colorField || defaultStroke,
                        strokeWidth: 4
                    })
                );
            } else {
                // X 與 Y 皆已佔用 -> 在對應位置畫出比例長度的線段
                const span = fields.positionY === "exponent" ? 0.6 : 0.45;
                marks.push(
                    Plot.ruleX(sortedByLen, {
                        x: fields.positionX,
                        y1: fields.positionY,
                        y2: (d) => d[fields.positionY] + ((Number(d[fields.length]) || 0) / maxLen) * span,
                        fx: fields.column || undefined,
                        fy: fields.row || undefined,
                        stroke: colorField || defaultStroke,
                        strokeWidth: 4
                    })
                );
            }
        } else {
            const numericFields = new Set(["exponent", "mantissa", "eplusm"]);
            const isBothNumeric =
                numericFields.has(fields.positionX) && numericFields.has(fields.positionY);

            if (isBothNumeric) {
                // X 與 Y 皆為連續數值時，用垂直/水平 Rule 線段代替 Bar（避免 band scale 寬度為 0 報錯）
                if (fields.positionX === "mantissa") {
                    const baselineY = fields.positionY === "eplusm" ? minExp : minExp - 0.3;
                    marks.push(
                        Plot.ruleX(rows, {
                            x: fields.positionX,
                            y1: baselineY,
                            y2: fields.positionY,
                            fx: fields.column || undefined,
                            fy: fields.row || undefined,
                            stroke: colorField || defaultStroke,
                            strokeWidth: 3
                        })
                    );
                } else {
                    const baselineX = fields.positionX === "eplusm" ? minExp : minExp - 0.3;
                    marks.push(
                        Plot.ruleY(rows, {
                            y: fields.positionY,
                            x1: baselineX,
                            x2: fields.positionX,
                            fx: fields.column || undefined,
                            fy: fields.row || undefined,
                            stroke: colorField || defaultStroke,
                            strokeWidth: 3
                        })
                    );
                }
            } else {
                // Nominal / Ordinal Line mark renders as Bar (or Rule when the orthogonal axis is unassigned)
                const isHorizontal =
                    fields.positionX === "eplusm" ||
                    fields.positionX === "exponent" ||
                    fields.positionX === "mantissa" ||
                    (fields.length && !fields.positionY);

                const valField = isHorizontal
                    ? (fields.positionX || fields.length)
                    : (fields.positionY || fields.length);
                const sortedByVal = [...rows].sort(
                    (a, b) => (Number(b[valField]) || 0) - (Number(a[valField]) || 0)
                );

                if (isHorizontal) {
                    const valField = fields.positionX || fields.length;
                    const baselineX =
                        valField === "eplusm"
                            ? minExp
                            : valField === "exponent"
                            ? minExp - 0.3
                            : 0;

                    if (!fields.positionY) {
                        // Y 軸未分配時，所有資料在同一個 Y 通道，改用垂直短線標示各值位置，避免實心長條完全互相遮蓋
                        marks.push(
                            Plot.ruleX(sortedByVal, {
                                x: valField,
                                fx: fields.column || undefined,
                                fy: fields.row || undefined,
                                stroke: colorField || defaultStroke,
                                strokeWidth: 3
                            })
                        );
                    } else {
                        marks.push(
                            Plot.barX(sortedByVal, {
                                y: fields.positionY,
                                x1: baselineX,
                                x2: valField,
                                fx: fields.column || undefined,
                                fy: fields.row || undefined,
                                fill: colorField || defaultFill,
                                stroke: colorField || defaultStroke,
                                strokeWidth: 1.2
                            })
                        );
                    }
                } else {
                    const valField = fields.positionY || fields.length;
                    const baselineY =
                        valField === "eplusm"
                            ? minExp
                            : valField === "exponent"
                            ? minExp - 0.3
                            : 0;

                    if (!fields.positionX) {
                        // X 軸未分配時（如 #14: EplusM -> Position Y, Sentiment -> Color Intensity），改用水平線段顯示各色階位置
                        marks.push(
                            Plot.ruleY(sortedByVal, {
                                y: valField,
                                fx: fields.column || undefined,
                                fy: fields.row || undefined,
                                stroke: colorField || defaultStroke,
                                strokeWidth: 3
                            })
                        );
                    } else {
                        marks.push(
                            Plot.barY(sortedByVal, {
                                x: fields.positionX,
                                y1: baselineY,
                                y2: valField,
                                fx: fields.column || undefined,
                                fy: fields.row || undefined,
                                fill: colorField || defaultFill,
                                stroke: colorField || defaultStroke,
                                strokeWidth: 1.2
                            })
                        );
                    }
                }
            }
        }
    } else if (mark === "area-line") {
        // Sort chronologically so area polygon connects properly
        const sortedRows = [...rows].sort((a, b) => a.Date - b.Date);

        if (fields.positionX === "Date") {
            const baselineY =
                fields.positionY === "eplusm"
                    ? minExp
                    : fields.positionY === "exponent"
                    ? minExp - 0.3
                    : 0;
            marks.push(
                Plot.areaY(sortedRows, {
                    x: "Date",
                    y1: baselineY,
                    y2: fields.positionY,
                    fill: colorField || defaultFill,
                    fillOpacity: 0.85,
                    stroke: colorField ? undefined : defaultStroke,
                    strokeWidth: 1.5
                })
            );
        } else {
            const baselineX =
                fields.positionX === "eplusm"
                    ? minExp
                    : fields.positionX === "exponent"
                    ? minExp - 0.3
                    : 0;
            marks.push(
                Plot.areaX(sortedRows, {
                    y: "Date",
                    x1: baselineX,
                    x2: fields.positionX,
                    fill: colorField || defaultFill,
                    fillOpacity: 0.85,
                    stroke: colorField ? undefined : defaultStroke,
                    strokeWidth: 1.5
                })
            );
        }
    }
    
    // Draw border frame around populated facet cells when Column or Row is active
    if (fields.column || fields.row) {
        marks.push(Plot.frame({ stroke: "#1f2348", strokeWidth: 1.1 }));
    }

    // 3. Assemble Plot configuration
    return Plot.plot({
        width: computedWidth,
        height: computedHeight,
        marginTop: computedMarginTop,
        marginLeft: computedMarginLeft,
        marginBottom: computedMarginBottom,
        marginRight: computedMarginRight,
        style: { color: "#1f2348", fontSize: "12px" },
        grid: fields.positionY !== "eplusm" && fields.positionX !== "eplusm",
        x: {
            ...buildAxisScale(fields.positionX, minExp, maxExp, formatFieldLabel(fields.positionX), "x"),
            ...(mark === "point" && fields.positionX ? { inset: fields.area ? 26 : 10 } : {})
        },
        y: {
            ...buildAxisScale(fields.positionY, minExp, maxExp, formatFieldLabel(fields.positionY), "y"),
            ...(mark === "point" && fields.positionY ? { inset: fields.area ? 26 : 10 } : {})
        },
        fx: fields.column
            ? {
                  label: formatFieldLabel(fields.column),
                  padding: 0.12,
                  tickFormat: fields.column === "exponent" ? formatExponentTick : undefined
              }
            : undefined,
        fy: fields.row
            ? {
                  label: formatFieldLabel(fields.row),
                  labelOffset: 115,
                  padding: 0.12,
                  reverse: fields.row === "exponent",
                  tickFormat: fields.row === "exponent" ? formatExponentTick : undefined
              }
            : undefined,
        r: fields.area ? { range: [4, 24] } : undefined,
        color: colorField
            ? {
                label: formatFieldLabel(colorField),
                legend: true,
                ...(fields.colorHue
                    ? { scheme: "observable10" }
                    : fields.colorIntensity === "Sentiment"
                    ? {
                          domain: SENTIMENT_ORDER,
                          range: [
                              "#c6dbef", "#9ecae1", "#6baed6", "#4292c6", "#2171b5", "#08519c", "#08306b"
                          ]
                      }
                    : { range: ["#9ecae1", "#08306b"] }),
                tickFormat: fields.colorIntensity === "exponent" ? formatExponentTick : undefined
              }
            : undefined,
        symbol: fields.shape ? { label: formatFieldLabel(fields.shape), legend: true } : undefined,
        marks
    });
}