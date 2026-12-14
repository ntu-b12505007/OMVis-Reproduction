import { parquetReadObjects } from "hyparquet";
import { compressors } from "hyparquet-compressors";

// Decompose positive value v into normalized mantissa m in [1, 10) and integer exponent e
export function decomposeOMV(v) {
    const num = Number(v);
    if (num <= 0 || Number.isNaN(num)) {
        throw new Error(`OMV value must be a positive number, received: ${v}`);
    }

    const exponent = Math.floor(Math.log10(num));
    const mantissa = num / Math.pow(10, exponent);
    const eplusm = exponent + (mantissa - 1) / 9;

    return {
        Views: num,
        exponent,
        mantissa,
        eplusm
    };
}

// Convert Parquet timestamp values into standard JavaScript Date objects
function normalizeDate(rawDate) {
    if (rawDate instanceof Date) {
        return rawDate;
    }
    const num = Number(rawDate);
    // Handle microsecond timestamps (e.g., 1516579200000000) vs millisecond timestamps
    const ms = Math.abs(num) > 1e14 ? num / 1000 : num;
    return new Date(ms);
}

// Read a single Parquet file from a URL and enrich rows with OMV components
async function readParquetDataset(url) {
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
    }

    const arrayBuffer = await response.arrayBuffer();
    const rows = await parquetReadObjects({
        file: arrayBuffer,
        compressors
    });

    return rows.map((row) => {
        const enriched = {
            ...row,
            ...decomposeOMV(row.Views)
        };

        if (row.Date !== undefined) {
            enriched.Date = normalizeDate(row.Date);
        }

        return enriched;
    });
}

// Load all 4 datasets matching the keys in generateCombinations.js
export async function loadAllDatasets(basePath = "/data") {
    const [nominalSmall, quantitativeSmall, rankingSmall, datesSmall] =
        await Promise.all([
            readParquetDataset(`${basePath}/nominalSm.parquet`),
            readParquetDataset(`${basePath}/quantitativeSm.parquet`),
            readParquetDataset(`${basePath}/ranking.parquet`),
            readParquetDataset(`${basePath}/datesSm.parquet`)
        ]);

    return {
        nominalSmall,
        quantitativeSmall,
        rankingSmall,
        datesSmall
    };
}