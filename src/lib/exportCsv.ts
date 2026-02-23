import { Expectation } from "@/context/ExpectationContext";

/**
 * Convert expectations array to a CSV string and trigger a download.
 */
export function exportExpectationsCsv(expectations: Expectation[]): void {
    const headers = [
        "Title",
        "Expected Value",
        "Actual Value",
        "Unit",
        "Expected Date",
        "Confidence Level",
        "Status",
        "Accuracy (%)",
        "Created At",
    ];

    const rows = expectations.map((e) => [
        `"${e.title.replace(/"/g, '""')}"`,
        e.expectedValue,
        e.actualValue !== undefined ? e.actualValue : "",
        e.unit,
        e.expectedDate,
        e.confidenceLevel,
        e.status,
        e.accuracy !== undefined ? e.accuracy : "",
        e.createdAt,
    ]);

    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `realitygap-export-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
}
