
import { handleFetchGins } from "@/app/manager/ginManager";
import { useAppDispatch } from "@/app/store";

import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  Tabs,
  TabsList,
  TabsTrigger,
} from "@/components/ui";

import axios from "axios";

import {
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Loader2,
  RefreshCw,
  Search,
} from "lucide-react";

import { Fragment, useEffect, useMemo, useState } from "react";

interface GinListPageProps {
  type: "putaway" | "flow-through";
}

const PAGE_SIZE = 10;

const GinListPage = ({ type }: GinListPageProps) => {
  const dispatch = useAppDispatch();

  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(false);

  const [responseData, setResponseData] = useState<any[]>([]);

  const [expandedRow, setExpandedRow] = useState<number | null>(null);

  const [search, setSearch] = useState("");

  const [statusTab, setStatusTab] = useState<
    "Pending" | "Partial" | "Completed"
  >("Pending");

  const ginType = type === "putaway" ? 2 : 1;

  useEffect(() => {
    getHistoryDetails(statusTab, "PutAwayCollection");
  }, [statusTab]);

  const getHistoryDetails = async (status: string, screenName: string) => {
    try {
      setLoading(true);

      const payload = {
        type: status,
        screenName,
      };

      const response = await axios.post(
        "https://firstbluepencil26.conveyor.cloud/api/v1/users/get_history_details",
        payload,
      );

      const data = response?.data?.data || [];

      const formattedData = data.map((row: any) => {
        let parsed = [];

        try {
          parsed = row.LineData
            ? typeof row.LineData === "string"
              ? JSON.parse(row.LineData)
              : row.LineData
            : [];
        } catch {
          parsed = [];
        }

        return {
          ...row,

          LineData: parsed,
        };
      });

      setResponseData(formattedData);
    } catch (error) {
      console.log("API Error:", error);
    } finally {
      setLoading(false);
    }
  };

  const filteredData = useMemo(() => {
    return responseData.filter((row: any) =>
      Object.values(row)
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase()),
    );
  }, [responseData, search]);

  const paginatedData = useMemo(() => {
    return filteredData.slice(
      (page - 1) * PAGE_SIZE,

      page * PAGE_SIZE,
    );
  }, [filteredData, page]);

  const totalPages = Math.ceil(filteredData.length / PAGE_SIZE);

  return (
    <div className="space-y-6 pb-10">
      <Card
        className="
border-0
rounded-[32px]
overflow-hidden
shadow-[0_20px_50px_rgba(166,46,156,0.10)]
"
      >
        <CardHeader>
          <div className="flex justify-between items-center">
            <Tabs
              value={statusTab}
              onValueChange={(value: any) => {
                setStatusTab(value);

                setPage(1);
              }}
            >
              <TabsList className="bg-[#F9EDF6] rounded-xl p-1">
                <TabsTrigger
                  value="Pending"
                  className="data-[state=active]:bg-[#A74A8C] data-[state=active]:text-[#D8B667] data-[state=active]:shadow-sm rounded-lg"
                >
                  Pending
                </TabsTrigger>

                <TabsTrigger
                  value="Partial"
                  className="data-[state=active]:bg-[#A74A8C] data-[state=active]:text-[#D8B667] data-[state=active]:shadow-sm rounded-lg"
                >
                  Partial
                </TabsTrigger>

                <TabsTrigger
                  value="Completed"
                  className="data-[state=active]:bg-[#A74A8C] data-[state=active]:text-[#D8B667] data-[state=active]:shadow-sm rounded-lg"
                >
                  Completed
                </TabsTrigger>
              </TabsList>
            </Tabs>

            <div className="flex gap-3">
              <div className="relative">
                <Search
                  className="
absolute
left-3
top-3
h-4
w-4
text-[#A74A8C]
"
                />

                <input
                  type="text"
                  placeholder="Search..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);

                    setPage(1);
                  }}
                  className="
border
border-[#DDB9D7]
rounded-md
pl-10
pr-3
py-2
w-[250px]
outline-none
focus:border-[#A62E9C]
focus:ring-2
focus:ring-[#A62E9C]/20
"
                />
              </div>

              <Button
                variant="outline"
                onClick={() => {
                  dispatch(
                    handleFetchGins({
                      gin_type: ginType,
                      page,
                      size: PAGE_SIZE,
                      is_paginate: true,
                    }),
                  );

                  getHistoryDetails(statusTab, "PutAwayCollection");
                }}
                className="border-[#A62E9C] bg-gradient-to-r from-white to-[#A62E9C] text-[#D8B667] hover:from-[#A74A8C] hover:to-[#A62E9C] hover:text-[#D8B667]"
              >
                <RefreshCw
                  className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`}
                />
                Refresh
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="overflow-auto p-0">
          <table className="w-full">
            <thead>
              <tr className="bg-[#F9EDF6] text-[#A62E9C]">
                <th className="px-4 py-4">SL NO</th>

                {filteredData.length > 0 &&
                  Object.keys(filteredData[0])

                    .filter((col) => col !== "LineData")

                    .map((column) => (
                      <th
                        key={column}
                        className="
px-4
py-4
text-left
font-semibold
"
                      >
                        {column.replace(/_/g, " ")}
                      </th>
                    ))}
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan={50}
                    className="
text-center
py-20
"
                  >
                    <Loader2
                      className="
animate-spin
mx-auto
text-[#A62E9C]
"
                    />
                  </td>
                </tr>
              ) : paginatedData.length > 0 ? (
                paginatedData.map((row: any, index: number) => (
                  <Fragment key={index}>
                    <tr
                      className="
border-b
border-[#F0DDED]
hover:bg-[#FDF6FC]
cursor-pointer
"
                      onClick={() => {
                        setExpandedRow(expandedRow === index ? null : index);
                      }}
                    >
                      <td className="px-4 py-4">
                        {(page - 1) * PAGE_SIZE + index + 1}
                      </td>

                      {Object.entries(row)

                        .filter(([key]) => key !== "LineData")

                        .map(([key, value]: any, idx) => (
                          <td
                            key={idx}
                            className="
px-4
py-4
"
                          >
                            {key === "STATUS" ? (
                              <Badge className="bg-[#A74A8C] text-white hover:bg-[#A62E9C]">
                                {value}
                              </Badge>
                            ) : (
                              String(value ?? "---")
                            )}
                          </td>
                        ))}
                    </tr>

                    {expandedRow === index && row.LineData?.length > 0 && (
                      <tr>
                        <td
                          colSpan={Object.keys(row).length}
                          className="
bg-[#FDF6FC]
"
                        >
                          <div className="p-4">
                            <div className="font-bold mb-4 text-[#A62E9C]">
                              Line Details
                            </div>

                            <div
                              className={`
border
border-[#E8CDE3]
overflow-y-auto
${row.LineData.length > 10 ? "max-h-[400px]" : ""}
`}
                            >
                              <table className="w-full">
                                <thead
                                  className="
sticky
top-0
bg-[#F9EDF6]
text-[#A62E9C]
z-10
"
                                >
                                  <tr>
                                    {Object.keys(row.LineData[0])

                                      .map((col) => (
                                        <th
                                          key={col}
                                          className="
border
border-[#E8CDE3]
p-2
font-semibold
"
                                        >
                                          {col}
                                        </th>
                                      ))}
                                  </tr>
                                </thead>

                                <tbody>
                                  {row.LineData.map((line: any, i: number) => (
                                    <tr
                                      key={i}
                                      className="hover:bg-[#FDF6FC]"
                                    >
                                      {Object.values(line)

                                        .map((value: any, j: number) => (
                                          <td
                                            key={j}
                                            className="
border
border-[#E8CDE3]
p-2
"
                                          >
                                            {String(value ?? "---")}
                                          </td>
                                        ))}
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={50}
                    className="
text-center
py-20
"
                  >
                    <ClipboardCheck
                      className="
mx-auto
mb-2
text-[#A74A8C]
"
                    />
                    <span className="text-[#A62E9C]">
                      No Records Found
                    </span>
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          <div className="flex justify-end gap-4 p-5 items-center">
            <Button
              size="sm"
              variant="outline"
              disabled={page === 1}
              onClick={() => setPage((p) => p - 1)}
              className="border-[#A62E9C] text-[#A62E9C] hover:bg-[#F9EDF6] disabled:opacity-40"
            >
              <ChevronLeft />
            </Button>

            <span className="text-[#A62E9C] font-semibold">
              {page}/{totalPages || 1}
            </span>

            <Button
              size="sm"
              disabled={page === totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="bg-gradient-to-r from-white to-[#A62E9C] text-[#D8B667] hover:from-[#A74A8C] hover:to-[#A62E9C] disabled:opacity-40"
            >
              <ChevronRight />
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default GinListPage;
