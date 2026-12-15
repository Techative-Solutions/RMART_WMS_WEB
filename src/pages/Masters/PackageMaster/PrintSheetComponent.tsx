
import React from "react";
import Barcode from "react-barcode";

interface PackagingItem {
  id: number;
  barcode: string;
  whscode: string;
  createdAt: string;
}

const chunkArray = <T,>(arr: T[], size: number): T[][] => {
  const chunks: T[][] = [];
  for (let i = 0; i < arr.length; i += size) {
    chunks.push(arr.slice(i, i + size));
  }
  return chunks;
};

export const PrintSheetComponent = React.forwardRef<
  HTMLDivElement,
  {
    packages: PackagingItem[];
    warehouses: any[];
    titleOverride?: string;
    subtitleOverride?: string;
  }
>(({ packages, warehouses, titleOverride, subtitleOverride }, ref) => {
  const pages = chunkArray(packages, 10);

  return (
    <div
      ref={ref}
      style={{
        backgroundColor: "#fff",
        boxSizing: "border-box",
        width: "210mm",
      }}
    >
      <style>{`
        @media print {
          @page {
            margin: 0;
            size: A4 portrait;
          }
          body {
            margin: 0;
          }
        }
      `}</style>

      {pages.map((pagePackages, pageIdx) => (
        <div
          key={pageIdx}
          className="barcode-print-page"
          style={{
            width: "210mm",
            height: "297mm",
            padding: "12mm 10mm 10mm 10mm",
            boxSizing: "border-box",
            display: "grid",
            gridTemplateColumns: "repeat(2, 92mm)",
            gridTemplateRows: "repeat(5, 50mm)",
            columnGap: "6mm",
            rowGap: "6mm",
            justifyContent: "center",
            alignContent: "start",
            pageBreakAfter: pageIdx < pages.length - 1 ? "always" : "auto",
            breakAfter: pageIdx < pages.length - 1 ? "page" : "auto",
          }}
        >
          {pagePackages.map((pkg, idx) => {
            const wh = warehouses.find(
              (w: any) =>
                (w.warehouse_code || w.warehouse_Code)?.trim().toLowerCase() ===
                pkg.whscode?.trim().toLowerCase(),
            );
            const displayName =
              titleOverride ||
              (wh
                ? wh.warehouse_name || wh.warehouse_Name || wh.warehouse_came
                : pkg.whscode);

            return (
              <div
                key={`${pkg.id}-${idx}`}
                className="barcode-label-card"
                style={{
                  border: "1.5px solid #A74A8C",
                  borderRadius: 8,
                  padding: "4mm 3mm",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: "#fff",
                  width: "92mm",
                  height: "50mm",
                  boxSizing: "border-box",
                }}
              >
                <p
                  style={{
                    fontSize: "14px",
                    color: "#000000",
                    margin: "0 0 3mm 0",
                    textAlign: "center",
                    fontWeight: "900",
                    textTransform: "uppercase",
                    letterSpacing: 0.5,
                    wordBreak: "break-all",
                    fontFamily: "sans-serif",
                  }}
                >
                  {displayName}
                </p>

                {subtitleOverride ? (
                  <p
                    style={{
                      fontSize: "11px",
                      color: "#A74A8C",
                      margin: "0 0 2mm 0",
                      textAlign: "center",
                      fontWeight: "700",
                      letterSpacing: 0.5,
                      fontFamily: "monospace",
                    }}
                  >
                    {subtitleOverride}
                  </p>
                ) : null}

                <div
                  style={{
                    width: "100%",
                    display: "flex",
                    justifyContent: "center",
                    overflow: "hidden",
                  }}
                >
                  <Barcode
                    value={pkg.barcode || `ID-${pkg.id}`}
                    width={1.8}
                    height={60}
                    fontSize={0}
                    displayValue={false}
                    background="#ffffff"
                    lineColor="#000000"
                    margin={0}
                  />
                </div>

                <p
                  style={{
                    fontSize: "12px",
                    color: "#000000",
                    margin: "2.5mm 0 0 0",
                    textAlign: "center",
                    fontFamily: "monospace",
                    letterSpacing: 0.5,
                    wordBreak: "break-all",
                    fontWeight: "bold",
                  }}
                >
                  {pkg.barcode}
                </p>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
});

PrintSheetComponent.displayName = "PrintSheetComponent";

