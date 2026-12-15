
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
import api from "@/lib/api";
import { API_ENDPOINTS } from "@/core/config/endpoints";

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

  const [searchText, setSearchText] = useState("");

  const [responseData, setResponseData] = useState<any[]>([]);

  const [expandedRow, setExpandedRow] = useState<number | string | null>(null);

  const [statusTab, setStatusTab] = useState<
    "Pending" | "Partial" | "Completed"
  >("Pending");

  const ginType = type === "putaway" ? 2 : 1;

  useEffect(() => {
    getHistoryDetails(statusTab, "PutAwayDispatch");
  }, [statusTab]);

  const getHistoryDetails = async (status: string, screenName: string) => {
    try {
      setLoading(true);

      const payload = {
        type: status,
        screenName,
      };

      const response = await api.get(
        `api/v1/${API_ENDPOINTS.TRANSACTIONS.DISPATCH.GET_HISTORY}`,
        { params: payload }
      );

      const data = response?.data?.data || [];

      const formattedData = data.map((row: any) => {
        let parsedLineData = [];

        try {
          const lineData = row.LineData || row.LINEDATA;

          parsedLineData = lineData
            ? typeof lineData === "string"
              ? JSON.parse(lineData)
              : lineData
            : [];
        } catch {
          parsedLineData = [];
        }

        return {
          ...row,

          LineData: parsedLineData,
        };
      });

      setResponseData(formattedData);
    } catch (error) {
      console.log("API Error:", error);
    } finally {
      setLoading(false);
    }
  };

  /* Search */

  const filteredData = useMemo(() => {
    return responseData.filter((item) => {
      if (!searchText) return true;

      return Object.values(item)

        .join(" ")

        .toLowerCase()

        .includes(searchText.toLowerCase());
    });
  }, [responseData, searchText]);

  /* Pagination */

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
            <div className="flex gap-4 items-center">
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

              <div
                className="
flex
items-center
border
border-[#DDB9D7]
rounded-md
px-3
focus-within:border-[#A62E9C]
focus-within:ring-2
focus-within:ring-[#A62E9C]/20
"
              >
                <Search
                  className="
w-4
h-4
mr-2
text-[#A74A8C]
"
                />

                <input
                  placeholder="Search..."
                  value={searchText}
                  onChange={(e) => {
                    setSearchText(e.target.value);

                    setPage(1);
                  }}
                  className="
outline-none
py-2
"
                />
              </div>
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

                getHistoryDetails(
                  statusTab,

                  "PutAwayDispatch",
                );
              }}
              className="
border-[#A62E9C]
bg-gradient-to-r
from-white
to-[#A62E9C]
text-[#D8B667]
hover:from-[#A74A8C]
hover:to-[#A62E9C]
hover:text-[#D8B667]
"
            >
              <RefreshCw
                className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`}
              />
              Refresh
            </Button>
          </div>
        </CardHeader>

        <CardContent
          className="
overflow-auto
p-0
"
        >
          <table
            className="
w-full
"
          >
            <thead>
              <tr
                className="
bg-[#F9EDF6]
text-[#A62E9C]
"
              >
                <th
                  className="
px-5
py-4
"
                >
                  SL NO
                </th>

                {responseData.length > 0 &&
                  Object.keys(responseData[0])

                    .filter((col) => col !== "LineData" && col !== "LINEDATA")

                    .map((column) => (
                      <th
                        key={column}
                        className="
px-5
py-4
text-left
uppercase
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
                    colSpan={100}
                    className="
py-20
text-center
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
                paginatedData.map((row: any, index: number) => {
                  const rowId = row.ID || row.Dispatch_ID || index;

                  return (
                    <Fragment key={rowId}>
                      <tr
                        className="
border-b
border-[#F0DDED]
cursor-pointer
hover:bg-[#FDF6FC]
"
                        onClick={() => {
                          setExpandedRow(expandedRow === rowId ? null : rowId);
                        }}
                      >
                        <td
                          className="
px-5
py-5
"
                        >
                          {(page - 1) * PAGE_SIZE + index + 1}
                        </td>

                        {Object.entries(row)

                          .filter(
                            ([key]) => key !== "LineData" && key !== "LINEDATA",
                          )

                          .map(([key, value]: any, idx) => (
                            <td
                              key={idx}
                              className="
px-5
py-5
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

                      {expandedRow === rowId && row.LineData?.length > 0 && (
                        <tr>
                          <td
                            colSpan={
                              Object.keys(row)

                                .filter(
                                  (x) => x !== "LineData" && x !== "LINEDATA",
                                ).length + 1
                            }
                            className="
bg-[#FDF6FC]
"
                          >
                            <div
                              className="
p-5
"
                            >
                              <div
                                className="
font-bold
mb-3
text-[#A62E9C]
"
                              >
                                Line Details
                              </div>

                              <div
                                className="
max-h-[400px]
overflow-y-auto
border
border-[#E8CDE3]
"
                              >
                                <table
                                  className="
w-full
bg-white
"
                                >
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

                                        .map((column) => (
                                          <th
                                            key={column}
                                            className="
px-4
py-3
font-semibold
"
                                          >
                                            {column}
                                          </th>
                                        ))}
                                    </tr>
                                  </thead>

                                  <tbody>
                                    {row.LineData.map(
                                      (line: any, lineIndex: number) => (
                                        <tr
                                          key={lineIndex}
                                          className="
border-b
border-[#F0DDED]
hover:bg-[#FDF6FC]
"
                                        >
                                          {Object.values(line)

                                            .map((value: any, i) => (
                                              <td
                                                key={i}
                                                className="
px-4
py-3
"
                                              >
                                                {String(value ?? "---")}
                                              </td>
                                            ))}
                                        </tr>
                                      ),
                                    )}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })
              ) : (
                <tr>
                  <td
                    colSpan={100}
                    className="
text-center
py-20
"
                  >
                    <ClipboardCheck
                      className="
mx-auto
mb-3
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

          <div
            className="
flex
justify-end
gap-3
p-5
border-t
border-[#F0DDED]
"
          >
            <Button
              size="sm"
              variant="outline"
              disabled={page === 1}
              onClick={() => setPage((p) => p - 1)}
              className="
border-[#A62E9C]
text-[#A62E9C]
hover:bg-[#F9EDF6]
disabled:opacity-40
"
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
              className="
bg-gradient-to-r
from-white
to-[#A62E9C]
text-[#D8B667]
hover:from-[#A74A8C]
hover:to-[#A62E9C]
disabled:opacity-40
"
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
