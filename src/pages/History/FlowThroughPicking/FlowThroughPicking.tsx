
import { handleFetchGins } from "@/app/manager/ginManager";

import { useAppDispatch } from "@/app/store";

import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  Input,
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

  const [searchText, setSearchText] = useState("");

  const [statusTab, setStatusTab] = useState<
    "Pending" | "Partial" | "Completed"
  >("Pending");

  const ginType = type === "putaway" ? 2 : 1;

  useEffect(() => {
    getHistoryDetails(statusTab, "FlowThroughPicking");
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
        {
          headers: {
            "Content-Type": "application/json",
          },
        },
      );

      const formattedData = (response?.data?.data || []).map((item: any) => ({
        ...item,

        LINEDATA: item.LINEDATA ? JSON.parse(item.LINEDATA) : [],
      }));

      setResponseData(formattedData);
    } catch (error) {
      console.log("API Error:", error);
    } finally {
      setLoading(false);
    }
  };

  /* Search */

  const filteredData = useMemo(() => {
    return responseData.filter((row: any) =>
      Object.values(row)

        .join(" ")

        .toLowerCase()

        .includes(searchText.toLowerCase()),
    );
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
rounded-[32px]
overflow-hidden
shadow-lg"
      >
        <CardHeader>
          <div className="flex flex-wrap justify-between gap-4">
            <Tabs
              value={statusTab}
              onValueChange={(value: any) => {
                setStatusTab(value);

                setPage(1);
              }}
            >
              <TabsList>
                <TabsTrigger
                  value="Pending"
                  className="data-[state=active]:bg-[#A62E9C] data-[state=active]:text-[#D8B667]"
                >
                  Pending
                </TabsTrigger>

                <TabsTrigger
                  value="Partial"
                  className="data-[state=active]:bg-[#A62E9C] data-[state=active]:text-[#D8B667]"
                >
                  Partial
                </TabsTrigger>

                <TabsTrigger
                  value="Completed"
                  className="data-[state=active]:bg-[#A62E9C] data-[state=active]:text-[#D8B667]"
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
text-[#A74A8C]"
                />

                <Input
                  placeholder="Search..."
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  className="pl-10 border-[#A74A8C]/50 focus-visible:ring-[#A62E9C]"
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

                  getHistoryDetails(statusTab, "FlowThroughPicking");
                }}
                className="bg-gradient-to-r from-white to-[#A62E9C] text-[#D8B667] border-[#A62E9C] hover:from-[#A74A8C] hover:to-[#A62E9C] hover:text-[#D8B667]"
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
                <th className="px-5 py-4">SL NO</th>

                {responseData.length > 0 &&
                  Object.keys(responseData[0])

                    .filter((col) => col.toUpperCase() !== "LINEDATA")

                    .map((column) => (
                      <th
                        key={column}
                        className="
px-5
py-4
uppercase
text-left"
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
text-center
py-20"
                  >
                    <Loader2
                      className="
animate-spin
mx-auto
text-[#A62E9C]"
                    />
                  </td>
                </tr>
              ) : paginatedData.length > 0 ? (
                paginatedData.map((row: any, index: number) => (
                  <Fragment key={index}>
                    <tr
                      className="
cursor-pointer
hover:bg-[#FDF6FC]
border-b"
                      onClick={() => {
                        setExpandedRow(expandedRow === index ? null : index);
                      }}
                    >
                      <td className="px-5 py-5">
                        {(page - 1) * PAGE_SIZE + index + 1}
                      </td>

                      {Object.entries(row)

                        .filter(([key]) => key.toUpperCase() !== "LINEDATA")

                        .map(([key, value]: any, idx) => (
                          <td key={idx} className="px-5 py-5">
                            {key === "STATUS" ? (
                              <Badge
                                className={
                                  value === "Completed"
                                    ? "bg-[#A62E9C] text-white"
                                    : value === "Partial"
                                      ? "bg-[#A74A8C] text-white"
                                      : "bg-[#D8B667] text-[#5B4210]"
                                }
                              >
                                {value}
                              </Badge>
                            ) : (
                              String(value ?? "---")
                            )}
                          </td>
                        ))}
                    </tr>

                    {expandedRow === index && row.LINEDATA?.length > 0 && (
                      <tr>
                        <td
                          colSpan={
                            Object.keys(row).filter(
                              (x) => x.toUpperCase() !== "LINEDATA",
                            ).length + 1
                          }
                          className="bg-[#FDF6FC]"
                        >
                          <div className="p-5">
                            <div className="font-bold mb-3 text-[#A62E9C]">
                              Line Details
                            </div>

                            <div
                              className={`
border border-[#A74A8C]/30
rounded-lg
overflow-auto
${row.LINEDATA.length > 10 ? "max-h-[400px]" : ""}
`}
                            >
                              <table className="w-full">
                                <thead
                                  className="
sticky
top-0
bg-[#F9EDF6]
text-[#A62E9C]"
                                >
                                  <tr>
                                    {Object.keys(row.LINEDATA[0])

                                      .map((col: any) => (
                                        <th
                                          key={col}
                                          className="
px-4
py-3
text-left"
                                        >
                                          {col}
                                        </th>
                                      ))}
                                  </tr>
                                </thead>

                                <tbody>
                                  {row.LINEDATA.map((item: any, i: number) => (
                                    <tr
                                      key={i}
                                      className="border-b border-[#A74A8C]/20 hover:bg-[#FDF6FC]"
                                    >
                                      {Object.values(item)

                                        .map((value: any, j: number) => (
                                          <td
                                            key={j}
                                            className="
px-4
py-3"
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
                    colSpan={100}
                    className="
py-20
text-center"
                  >
                    <ClipboardCheck
                      className="
mx-auto
mb-2
text-[#A62E9C]"
                    />
                    No Records Found
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          <div className="flex justify-end gap-3 p-5">
            <Button
              size="sm"
              variant="outline"
              disabled={page === 1}
              onClick={() => setPage((p) => p - 1)}
              className="border-[#A62E9C] text-[#A62E9C] hover:bg-[#F9EDF6]"
            >
              <ChevronLeft />
            </Button>

            <span className="text-[#A74A8C]">
              {page}/{totalPages || 1}
            </span>

            <Button
              size="sm"
              disabled={page === totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="bg-gradient-to-r from-white to-[#A62E9C] text-[#D8B667] hover:from-[#A74A8C] hover:to-[#A62E9C]"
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
