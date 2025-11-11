import React, { useState, useEffect, useRef } from "react";
import {
    Box,
    Typography,
    Card,
    CardContent,
    CircularProgress,
    Button,
    TextField,
    Snackbar,
    Alert,
    Stack,
    MenuItem,
    Select,
    FormControl,
    InputLabel,
} from "@mui/material";
import { DataGrid } from "@mui/x-data-grid";

function App() {
    const [rows, setRows] = useState([]);
    const [filteredRows, setFilteredRows] = useState([]);
    const [loading, setLoading] = useState(true);
    const [convertLoading, setConvertLoading] = useState(false);
    const [selectedRows, setSelectedRows] = useState([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [invoicecount, setinvoicecount] = useState("");
    const [searchDate, setSearchDate] = useState("All");
    const [fromDate, setFromDate] = useState("");
    const [toDate, setToDate] = useState("");
    const [toast, setToast] = useState({
        open: false,
        message: "",
        severity: "success",
    });
    const projectNameRef = useRef("");

    const showToast = (message, severity = "success") => {
        setToast({ open: true, message, severity });
    };
    const handleCloseToast = () => setToast({ ...toast, open: false });

    useEffect(() => {
        const recordId = window.entity_id;
        window.ZOHO.CRM.API.getRecord({
            Entity: "State_Of_Work",
            approved: "both",
            RecordID: recordId,
        }).then((response) => {
            if (response?.data?.length > 0) {
                console.log("FUll response ", response)
                const record = response.data[0];
                const name = record?.Project_Name?.name || "Untitled";
                projectNameRef.current = name;
                console.log("The project name is:", name);
                const items = record.Invoice_Items || [];

                const formattedRows = items.map((item, index) => ({
                    id: item.id || index + 1,
                    Segment_Name: item?.Segment_Name?.name || "N/A",
                    Segment_ID: item?.Segment_Name?.id || null,
                    PDS_Services: item?.PDS_Services?.name || "N/A",
                    PDS_Services_ID: item?.PDS_Services?.id || null,
                    Task_Name: item?.Task_Name?.name || "N/A",
                    Task_ID: item?.Task_Name?.id || null,
                    Status: item?.Status || "N/A",
                    Total_Cost: item?.Total_Cost || 0,
                    Created_Date: item?.Created_Date || "N/A",
                    Converted: item?.Converted || false,
                }));

                setRows(formattedRows);
                setFilteredRows(formattedRows);
            }
            setLoading(false);
        });
    }, []);


    const fetchInvoiceCount = async () => {
        try {
            const response = await window.ZOHO.CRM.API.getRelatedRecords({
                Entity: "State_Of_Work",
                RecordID: window.entity_id,
                RelatedList: "Related_Invoice",
            });
            const count = response?.data?.length || 0;
            setinvoicecount(count);
        } catch (error) {
            console.error("Error fetching invoices:", error);
            setinvoicecount(0);
        }
    };


    useEffect(() => { fetchInvoiceCount(); }, []);


    const handleConvert = async () => {
        if (selectedRows.length === 0) {
            showToast("Please select items to convert.", "warning");
            return;
        }

        setConvertLoading(true);

        const selectedItems = rows.filter((r) => selectedRows.includes(r.id));
        const alreadyConverted = selectedItems.filter((i) => i.Converted);
        if (alreadyConverted.length > 0) {
            showToast("Some selected items are already converted!", "warning");
            setConvertLoading(false);
            return;
        }

        const newInvoiceItems = selectedItems.map((item) => ({
            product: { id: item.PDS_Services_ID, name: item.PDS_Services },
            Segment: { id: item.Segment_ID, name: item.Segment_Name },
            quantity: 1,
            list_price: item.Total_Cost || 0,
            net_total: item.Total_Cost || 0,
        }));

        const projectName = projectNameRef.current

        try {
            await window.ZOHO.CRM.API.insertRecord({
                Entity: "Invoices",
                APIData: {
                    Subject: `${projectName}-inv ${invoicecount + 1}`,
                    Invoice_Date: new Date().toISOString().split("T")[0],
                    Product_Details: newInvoiceItems,
                    SOW_Record: window.entity_id,
                    Status: "Created",
                },
                Trigger: ["workflow"],
            });
             await fetchInvoiceCount();

            const updatedInvoiceItems = rows.map((row) =>
                selectedRows.includes(row.id) ? { ...row, Converted: true } : row
            );

            const subformUpdate = updatedInvoiceItems.map((item) => ({
                id: item.id,
                Converted: item.Converted,
            }));

            await window.ZOHO.CRM.API.updateRecord({
                Entity: "State_Of_Work",
                APIData: {
                    id: window.entity_id,
                    Invoice_Items: subformUpdate,
                },
                Trigger: ["workflow"],
            });

            setRows(updatedInvoiceItems);
            setFilteredRows(updatedInvoiceItems);
            showToast("Invoice created and items converted successfully!");
        } catch (err) {
            console.error("Error during conversion:", err);
            showToast("Failed to create invoice or mark items converted.", "error");
        } finally {
            setConvertLoading(false);
        }
    };

    const handleSearch = (term, createdFilter, from, to) => {
        const value = term.toLowerCase();
        const today = new Date();
        const filtered = rows.filter((row) => {
            const matchText = row.Segment_Name?.toLowerCase().includes(value);
            let matchDate = true;

            const createdDate = new Date(row.Created_Date);
            const diffDays = (today - createdDate) / (1000 * 60 * 60 * 24);

            if (createdFilter === "Today") matchDate = diffDays < 1;
            else if (createdFilter === "Yesterday") matchDate = diffDays >= 1 && diffDays < 2;
            else if (createdFilter === "week") matchDate = diffDays <= 7;
            else if (createdFilter === "month") matchDate = diffDays <= 30;
            else if (createdFilter === "year") matchDate = diffDays <= 365;
            else if (createdFilter === "Custom" && from && to) {
                const fromDateObj = new Date(from);
                const toDateObj = new Date(to);
                matchDate = createdDate >= fromDateObj && createdDate <= toDateObj;
            }

            return matchText && matchDate;
        });

        setFilteredRows(filtered);
    };

    const todayStr = new Date().toISOString().split("T")[0]; // prevent future dates

    const columns = [
        { field: "Segment_Name", headerName: "Segment Name", flex: 1.5 },
        { field: "PDS_Services", headerName: "PDS Services", flex: 1.5 },
        { field: "Task_Name", headerName: "Task Name", flex: 1.5 },
        { field: "Status", headerName: "Status", flex: 0.8 },
        { field: "Total_Cost", headerName: "Total Cost", flex: 0.6 },
        { field: "Created_Date", headerName: "Created Date", flex: 0.8 },
        {
            field: "Converted",
            headerName: "Converted",
            flex: 0.6,
            renderCell: (params) => (
                <input
                    type="checkbox"
                    checked={!!params.value}
                    readOnly
                    style={{ transform: "scale(1.2)", cursor: "default" }}
                />
            ),
        },
    ];

    return (
        <Box sx={{ p: 3, background: "#f8f9fa", minHeight: "100vh" }}>
            <Card
                sx={{
                    p: 3,
                    boxShadow: 4,
                    borderRadius: 3,
                    backgroundColor: "white",
                    maxWidth: "1600px",
                    margin: "auto",
                }}
            >
                <CardContent>
                    <Typography variant="h5" gutterBottom fontWeight={600}>
                        Invoice Items
                    </Typography>

                    <Stack
                        direction={{ xs: "column", sm: "row" }}
                        spacing={2}
                        sx={{
                            mb: 3,
                            alignItems: "center",
                            justifyContent: "center",
                            flexWrap: "wrap",
                        }}
                    >
                        <TextField
                            label="Search by Segment Name"
                            variant="outlined"
                            value={searchTerm}
                            onChange={(e) => {
                                setSearchTerm(e.target.value);
                                handleSearch(e.target.value, searchDate, fromDate, toDate);
                            }}
                            size="small"
                            sx={{ width: { xs: "100%", sm: "250px" } }}
                        />

                        <FormControl size="small" sx={{ width: { xs: "100%", sm: "200px" } }}>
                            <InputLabel>Filter by Created</InputLabel>
                            <Select
                                value={searchDate}
                                onChange={(e) => {
                                    const value = e.target.value;
                                    setSearchDate(value);
                                    handleSearch(searchTerm, value, fromDate, toDate);
                                }}
                                label="Filter by Created"
                            >
                                <MenuItem value="All">All</MenuItem>
                                <MenuItem value="Today">Today</MenuItem>
                                <MenuItem value="Yesterday">Yesterday</MenuItem>
                                <MenuItem value="week">1 Week ago</MenuItem>
                                <MenuItem value="month">Month ago</MenuItem>
                                <MenuItem value="year">Year ago</MenuItem>
                                <MenuItem value="Custom">Custom (Between Dates)</MenuItem>
                            </Select>
                        </FormControl>

                        {searchDate === "Custom" && (
                            <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                                <TextField
                                    label="From"
                                    type="date"
                                    size="small"
                                    InputLabelProps={{ shrink: true }}
                                    value={fromDate}
                                    inputProps={{ max: todayStr }}
                                    onChange={(e) => {
                                        setFromDate(e.target.value);
                                        handleSearch(searchTerm, searchDate, e.target.value, toDate);
                                    }}
                                />
                                <TextField
                                    label="To"
                                    type="date"
                                    size="small"
                                    InputLabelProps={{ shrink: true }}
                                    value={toDate}
                                    inputProps={{ max: todayStr, min: fromDate }}
                                    onChange={(e) => {
                                        setToDate(e.target.value);
                                        handleSearch(searchTerm, searchDate, fromDate, e.target.value);
                                    }}
                                />
                            </Stack>
                        )}
                    </Stack>

                    {loading ? (
                        <Box sx={{ display: "flex", justifyContent: "center", py: 5 }}>
                            <CircularProgress />
                        </Box>
                    ) : (
                        <>
                            <Box
                                sx={{
                                    height: 450,
                                    width: "100%",
                                    "& .MuiDataGrid-cell": { fontSize: 14 },
                                    "& .converted-row": {
                                        backgroundColor: "#f5f5f5 !important",
                                        color: "#888",
                                        pointerEvents: "none",
                                    },
                                    "& .converted-row .MuiCheckbox-root": {
                                        color: "#bdbdbd !important",
                                    },
                                }}
                            >
                                <DataGrid
                                    rows={filteredRows}
                                    columns={columns}
                                    checkboxSelection
                                    disableRowSelectionOnClick
                                    pageSize={5}
                                    rowsPerPageOptions={[5, 10]}
                                    onRowSelectionModelChange={setSelectedRows}
                                    isRowSelectable={(params) => !params.row.Converted}
                                    getRowClassName={(params) =>
                                        params.row.Converted ? "converted-row" : ""
                                    }
                                />
                            </Box>


                            <Box sx={{ textAlign: "right", mt: 3 }}>
                                <Button
                                    variant="contained"
                                    color="primary"
                                    onClick={handleConvert}
                                    disabled={convertLoading}
                                    sx={{
                                        minWidth: "140px",
                                        py: 1,
                                        fontWeight: 500,
                                        transition: "all 0.3s ease",
                                        "&:hover": { transform: "translateY(-2px)" },
                                    }}
                                >
                                    {convertLoading ? (
                                        <CircularProgress
                                            size={22}
                                            color="inherit"
                                            sx={{ mr: 1 }}
                                        />
                                    ) : null}
                                    {convertLoading ? "Converting..." : "Convert"}
                                </Button>
                            </Box>
                        </>
                    )}
                </CardContent>
            </Card>

            <Snackbar
                open={toast.open}
                autoHideDuration={4000}
                onClose={handleCloseToast}
                anchorOrigin={{ vertical: "top", horizontal: "center" }}
            >
                <Alert
                    onClose={handleCloseToast}
                    severity={toast.severity}
                    sx={{ width: "100%" }}
                >
                    {toast.message}
                </Alert>
            </Snackbar>
        </Box>
    );
}

export default App;
