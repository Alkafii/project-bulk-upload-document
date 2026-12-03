const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

function getWIBTimestamp() {
    return new Date(Date.now() + WIB_OFFSET_MS)
        .toISOString()
        .slice(0, 19)
        .replace("T", " ");
}

function formatWIBDateTime(value) {
    if (!value) return "-";

    let date;

    if (value instanceof Date) {
        date = value;
    } else {
        const timestamp = String(value);

        // Timestamp tanpa zona waktu dianggap sebagai WIB.
        const hasTimezone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(timestamp);

        date = new Date(
            hasTimezone
                ? timestamp
                : `${timestamp.replace(" ", "T")}+07:00`
        );
    }

    if (Number.isNaN(date.getTime())) return "-";

    return date.toLocaleString("id-ID", {
        timeZone: "Asia/Jakarta"
    });
}

export {
    getWIBTimestamp,
    formatWIBDateTime
};