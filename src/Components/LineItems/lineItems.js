import React, { useState, useRef, useLayoutEffect } from 'react';
import { Grid2 as Grid, Box, Button, TextField, IconButton, MenuItem, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography,Divider ,Autocomplete, CircularProgress,Avatar } from '@mui/material';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import Delete from '@mui/icons-material/Delete';
import SendIcon from "@mui/icons-material/Send";
import Backdrop from '@mui/material/Backdrop';
import Snackbar from "@mui/material/Snackbar";
import Alert from "@mui/material/Alert";

const LineItems = () => {
  const [rows, setRows] = useState([
    {
      vendor: '',
      product: '',
      description: '',
      qty: 0,
      price: 0,
      total: 0,
      conFee:0,
      gtotal:0,
      subtotal:0
    },
  ]);

  const lastRowRef = useRef(null);
  const handleAddRow = () => {
    const newRows = [
      ...rows,
      {
        vendor: '',
        product: '',
        description: '',
        qty: 0,
        price: 0,
        total: 0,
        conFee: 0,
        gtotal: 0,
        subtotal: 0,
      },
    ];
    setRows(newRows);
    setTimeout(() => {
      if (lastRowRef.current) {
        lastRowRef.current.scrollIntoView({ behavior: 'smooth' });
      }
    }, 100);
  };

  const handleDeleteRow = (index) => {
    setRows((prevRows) => prevRows.filter((_, i) => i !== index));
  };

  const handleInputChange = (index, field, value) => {
    const newRows = [...rows];
    newRows[index][field] = field === 'qty' || field === 'price' ? Number(value) : value;
    newRows[index].total = newRows[index].qty * newRows[index].price;
    newRows[index].conFee = (newRows[index].total * 0.03).toFixed(2);
    newRows[index].gtotal = (parseFloat(newRows[index].total) + parseFloat(newRows[index].conFee)).toFixed(2);
    newRows[index].subtotal = newRows[index].total;
    setRows(newRows);
  };

  const [errors, setErrors] = useState({
    vendor: false,
    product: false,
  });

  const validateFields = () => {
    const newErrors = { vendor: false, product: false };
    let hasError = false;

    rows.forEach((row) => {
      // Validate Vendor field
      if (!row.vendor) {
        newErrors.vendor = true;
        hasError = true;
      }
      // Validate Product field
      if (!row.product) {
        newErrors.product = true;
        hasError = true;
      }
    });

    setErrors(newErrors);
    return !hasError;
  };

  const [open, setOpen] = React.useState(false);
  const [filteredVendors, setFilteredVendors] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isProductSearching, setIsProductSearching] = useState(false);
  const [searchedVendor, setSearchedVendor] = useState(null);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const [submitDisabled, setSubmitDisabled] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState("");

  const fetchData = async () => {
    const entityId = window.zohoWidgetData.EntityId[0];
    try {
      const response = await window.ZOHO.CRM.API.getRecord({
        Entity: "Fence_Quote_Requests",
        RecordID: entityId,
      });
      console.log("response: ",response);
      if (response?.data?.length > 0) {
        const record = response.data[0];
        window.quotes = record.Quotes?.id || null;
        return {
          subject: record.Customer_Name || null,
          contact: record.Contact?.id || null,
          customerType: record.Customer_Type || null,
          street: record.Street || null,
          state: record.State || null,
          postalCode: record.Postal_Code || null,
          city: record.City || null,
        };
      } else {
        throw new Error("No data found for the given RecordID.");
      }
    } catch (error) {
      console.error("Error fetching data:", error);
      return null;
    }
  };
  const quoteCheck = () => {
    console.log("window.quotes", window.quotes);
    if (window.quotes !== null) {
      setSnackbarMessage("This record is already associated with a quote.");
      setSnackbarOpen(true);
      setSubmitDisabled(true);
    }
  };
  
  useLayoutEffect(() => {
    (async () => {
      await fetchData();
      quoteCheck(); 
    })();
  }, []);

  const handleSnackbarClose = () => {
    setSnackbarOpen(false);
  };

  const searchVendors = (vendorNameQuery) => {
    setIsSearching(true);
    window.ZOHO.CRM.API.searchRecord({
      Entity: "Vendors",
      Type: "word",
      Query: vendorNameQuery,
    })
      .then((response) => {
        if (response && response.data) {
          setFilteredVendors(response.data);
        } else {
          setFilteredVendors([]);
        }
        setIsSearching(false);
      })
      .catch((error) => {
        setFilteredVendors([]);
        setIsSearching(false);
      });
  };

  // const fetchProductsForVendor = (vendorID) => {
  //   setIsProductSearching(true);
  //   var func_name = "getproservicesproductsforwidget";
  //   var req_data ={};

  //   window.ZOHO.CRM.FUNCTIONS.execute(func_name, req_data)
  //     .then((response) => {
  //       if (response && response.details && response.details.output) {
  //         try {
  //           const data = JSON.parse(response.details.output);
  //           console.log("data: ",dynamicProducts);

  //           const dynamicProducts = Object.keys(data).flatMap((category) =>
  //             data[category].map((product) => ({
  //               ...product,
  //               Product_Category: category,
  //               Product_Name: product.Product_Name,
  //               id: product.id,
  //             }))
  //           );
  //           console.log("dynamicProducts: ",dynamicProducts);

  //           const config = {
  //               select_query: `
  //                   select Product_Name, id, Vendor_Name, Description, Unit_Price 
  //                   from Products 
  //                   where Vendor_Name.id = '${vendorID}' and Product_Name in ('${dynamicProducts.join("','")}')
  //                   limit 10
  //               `,
  //           };
  //           window.ZOHO.CRM.API.coql(config)
  //             .then((response) => {
  //               if (response && response.data && response.data.length > 0) {
  //                 console.log("fetchProductsForVendor data:", response.data);

  //                 const vendorProductsMap = response.data.reduce((acc, product) => {
  //                   acc[product.Product_Name] = product;
  //                   return acc;
  //                 }, {});

  //                 const allProducts = dynamicProducts.map((name) => {
  //                   const vendorProduct = vendorProductsMap[name] || {
  //                     Product_Name: name,
  //                     id: null,
  //                     Vendor_Name: { name: "N/A" },
  //                     Description: "",
  //                     Unit_Price: 0
  //                   };
  //                   return vendorProduct;
  //                 });

  //                 setFilteredProducts(allProducts);
  //               } else {
  //                 console.warn("No products found for vendor, showing all response products.");
  //                 const defaultProducts = dynamicProducts.map((name) => ({
  //                   Product_Name: name,
  //                   id: null,
  //                   Vendor_Name: { name: "N/A" },
  //                   Description: "",
  //                   Unit_Price: 0,
  //                 }));

  //                 setFilteredProducts(defaultProducts);
  //               }
  //               setIsProductSearching(false);
  //             })
  //             .catch((error) => {
  //               console.error("Error fetching products for vendor:", error);
  //               setFilteredProducts(dynamicProducts.map((name) => ({
  //                 Product_Name: name,
  //                 id: null,
  //                 Vendor_Name: { name: "N/A" },
  //                 Description: "",
  //                 Unit_Price: 0,
  //               })));
  //               setIsProductSearching(false);
  //             });

  //         } catch (error) {
  //           console.error("Error parsing JSON:", error);
  //           setFilteredProducts([]);
  //           setIsProductSearching(false);
  //         }
  //       }
  //     })
  //     .catch((error) => {
  //       console.error("Error fetching products:", error);
  //       setFilteredProducts([]);
  //       setIsProductSearching(false);
  //     });
  // };
  
  const fetchProductsForVendor = (vendorID) => {
    setIsProductSearching(true);
    var func_name = "getproservicesproductsforwidget";
    var req_data = {};
  
    window.ZOHO.CRM.FUNCTIONS.execute(func_name, req_data)
      .then((response) => {
        if (response && response.details && response.details.output) {
          try {
            const data = JSON.parse(response.details.output);

            const dynamicProducts = Object.keys(data).flatMap((category) =>
              data[category].map((product) => ({
                ...product,
                Product_Category: category,
              }))
            );
            console.log("dynamicProducts:", dynamicProducts);
            const productNames = dynamicProducts.map((p) => p.Product_Name);
            const config = {
              select_query: `
                  select Product_Name, id, Vendor_Name, Description, Unit_Price 
                  from Products 
                  where Vendor_Name.id = '${vendorID}' 
                  and Product_Name in ('${productNames.join("','")}')
                  limit 10
              `,
            };

            window.ZOHO.CRM.API.coql(config)
              .then((response) => {
                if (response && response.data && response.data.length > 0) {
                  console.log("fetchProductsForVendor data:", response.data);
                  const vendorProductsMap = response.data.reduce((acc, product) => {
                    acc[product.Product_Name] = product;
                    return acc;
                  }, {});

                  const allProducts = dynamicProducts.map((product) => ({
                    ...product,
                    ...vendorProductsMap[product.Product_Name],
                    id: vendorProductsMap[product.Product_Name]?.id || null,
                    Vendor_Name: vendorProductsMap[product.Product_Name]?.Vendor_Name || { name: "N/A" },
                    Description: vendorProductsMap[product.Product_Name]?.Description || "",
                    Unit_Price: vendorProductsMap[product.Product_Name]?.Unit_Price || 0,
                  }));
  
                  setFilteredProducts(allProducts);
                } else {
                  console.warn("No products found for vendor, keeping all products.");
                  setFilteredProducts(dynamicProducts);
                }
                setIsProductSearching(false);
              })
              .catch((error) => {
                console.error("Error fetching products for vendor:", error);
                setFilteredProducts(dynamicProducts);
                setIsProductSearching(false);
              });
  
          } catch (error) {
            console.error("Error parsing JSON:", error);
            setFilteredProducts([]);
            setIsProductSearching(false);
          }
        }
      })
      .catch((error) => {
        console.error("Error fetching products:", error);
        setFilteredProducts([]);
        setIsProductSearching(false);
      });
  };
  

  const handleVendorSearch = (event, value) => {
    if (value) {
      searchVendors(value);
    } else {
      setFilteredVendors([]);
    }
  };

  const handleVendorSelect = (event, selectedVendor, index) => {
    const newRows = [...rows];
    if (selectedVendor) {
      newRows[index].vendor = selectedVendor; 
      setSearchedVendor(selectedVendor);
      fetchProductsForVendor(selectedVendor.id); 
    } else {
      newRows[index].vendor = ''; 
      setSearchedVendor(null);
      setFilteredProducts([]); 
    }
    setRows(newRows);
  };

  const handleProductSelect = (event, selectedProduct, index) => {
    const newRows = [...rows];
    newRows[index].product = selectedProduct;
    newRows[index].description = selectedProduct.Description || '';
    newRows[index].qty = 1;
    newRows[index].price = selectedProduct.Unit_Price || 0;
    newRows[index].total = newRows[index].qty * newRows[index].price;
    newRows[index].conFee = (newRows[index].total * 0.03).toFixed(2);
    newRows[index].gtotal = (parseFloat(newRows[index].total) + parseFloat(newRows[index].conFee)).toFixed(2);
    newRows[index].subtotal = parseFloat(newRows[index].total);
    setRows(newRows);
    setSelectedProduct(selectedProduct || null);
  };

  const handleSubmit = async () => {
    setOpen(true);
    const productIDMap = {};
    const isValid = validateFields(); 
    if (!isValid) {
      console.error("Validation failed. Form submission aborted.");
      setOpen(false);
      return;
    }
  
    const upsertProducts = async () => {
      for (const product of rows) {
        console.log("product:", product);
        const APIData = {
          Product_Name: product.product.Product_Name,
          Vendor_Name: { id: product.vendor.id },
          Description: product.description,
          Unit_Price: product.price,
        };
        console.log("APIData: ", APIData);
        try {
          const response = await window.ZOHO.CRM.API.upsertRecord({
            Entity: "Products",
            APIData,
            Trigger: ["workflow"],
          });
          console.log("Upsert response for product:", response);
          if (response.data[0].code === "SUCCESS") {
            const productId = response.data[0].details.id;
            productIDMap[product.product.Product_Name] = productId;
            console.log("productIDMap[product.product.Product_Name]:: ",productIDMap[product.product.Product_Name]);
          } else {
            console.warn(`Failed to upsert product: ${product.product.Product_Name}`);
          }
        } catch (error) {
          console.error("Error upserting product:", error);
        }
      }
    };
    await upsertProducts();
    const fetchDataResult = await fetchData();
    if (!fetchDataResult) {
      console.error("Failed to fetch data. Submission aborted.");
      setOpen(false);
      return;
    }
  
    const { subject, contact, account, customerType, city, postalCode, state, street } = fetchDataResult;
    console.log("Rows Data:", rows);
  
    // Prepare the subform data
    const subformData = {
      Subject: subject,
      Customer_Type: customerType,
      Contact_Name: contact,
      Account_Name: account,
      Shipping_Street: street,
      ShippingStates: state,
      Shipping_Code: postalCode,
      Shipping_City: city,
      Quoted_Items: rows.map(row => ({
        Vendor: row.vendor.id,
        Product_Name: productIDMap[row.product.Product_Name],
        List_Price: row.price,
        Quantity: row.qty,
        Description: row.description,
      })),
    };
    console.log("subformData:", subformData);
  
    const func_name = "createquotes_proservices_widget";
    const req_data = {
      arguments: JSON.stringify({
        dataParam: subformData,
        proServicesID: window.zohoWidgetData.EntityId[0],
      }),
    };
  
    try {
      const response = await window.ZOHO.CRM.FUNCTIONS.execute(func_name, req_data);
      if (response.code === "success") {
        console.log("Function Response:", response);
        window.ZOHO.CRM.UI.Popup.closeReload();
        setOpen(false);
      } else {
        console.warn("Quote creation failed. Response:", response);
      }
    } catch (error) {
      console.error("Error executing function:", error);
    }
  };

  const handleExit = () => {
    window.ZOHO.CRM.UI.Popup.closeReload();
  }

  const handleClose = () => {
    setOpen(false);
  };
  return (
    <Box>
      <Paper  sx={{height: '90vh',padding: '40px'}} >
      <Snackbar
        open={snackbarOpen}
        autoHideDuration={6000}
        onClose={handleSnackbarClose}
        anchorOrigin={{ vertical: "top", horizontal: "center" }}
      >
        <Alert onClose={handleSnackbarClose} severity="warning" variant="filled">
          {snackbarMessage}
        </Alert>
      </Snackbar>
        <Typography sx={{ fontWeight: '600', color: '#666' }} variant="h5">Quotes</Typography>
        <TableContainer
          sx={{
            width: '100%',
            height:'50vh',
            marginTop: 2,
            maxHeight: '45vh',
            overflowY: 'auto',
            "&::-webkit-scrollbar": {
              width: "14px",
              backgroundColor: '#f5f5f5',
            },
            "&::-webkit-scrollbar-track": {
              backgroundColor: "#F5F5F5",
              borderRadius: "10px",
              boxShadow: "inset 0 0 6px rgba(0,0,0,0.1)",
            },
            "&::-webkit-scrollbar-thumb": {
              borderRadius: "10px",
              backgroundColor: "#fff",
              backgroundImage: `linear-gradient(
                to bottom,
                #4D9C41,
                #006940 60%,
                #19911D
              )`, 
            },
          }}
        >
          <Table size="large" aria-label="line items table">
            <TableHead>
              <TableRow sx={{ backgroundColor: '#006940', position: 'sticky', top: 0, zIndex: 1 }}>
                <TableCell sx={{ fontWeight: 600, fontSize: '16px', color: 'white', width: '5%' }}>#</TableCell>
                <TableCell sx={{ fontWeight: 600, fontSize: '16px', color: 'white', width: '20%' }}>Vendor</TableCell>
                <TableCell sx={{ fontWeight: 600, fontSize: '16px', color: 'white', width: '20%' }}>Product</TableCell>
                <TableCell sx={{ fontWeight: 600, fontSize: '16px', color: 'white', width: '20%' }}>Description</TableCell>
                <TableCell sx={{ fontWeight: 600, fontSize: '16px', color: 'white', width: '5%' }}>Qty</TableCell>
                <TableCell sx={{ fontWeight: 600, fontSize: '16px', color: 'white', width: '10%' }}>Price</TableCell>
                <TableCell sx={{ fontWeight: 600, fontSize: '16px', color: 'white', width: '10%' }}>Total</TableCell>
                <TableCell sx={{ fontWeight: 600, fontSize: '16px', color: 'white', width: '10%' }}>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((row, index) => (
                <TableRow key={index} ref={index === rows.length - 1 ? lastRowRef : null}>
                  <TableCell>{index + 1}</TableCell>

                  <TableCell>
                    <Autocomplete
                      size="small"
                      fullWidth
                      options={filteredVendors}
                      getOptionLabel={(option) => option.Vendor_Name || ""}
                      renderInput={(params) => (
                        <TextField
                          {...params}
                          label="Vendor Name"
                          margin="normal"
                          onChange={(e) => handleVendorSearch(e, e.target.value)}
                          InputProps={{
                            ...params.InputProps,
                            endAdornment: (
                              <>
                                {isSearching ? <CircularProgress size={20} /> : null}
                                {params.InputProps.endAdornment}
                              </>
                            ),
                          }}
                          error={errors.vendor}
                        />
                      )}
                      onChange={(e, selectedVendor) => handleVendorSelect(e, selectedVendor, index)}
                      value={row.vendor}
                    />
                  </TableCell>

                <TableCell>
              <Autocomplete
                size="small"
                fullWidth
                options={filteredProducts || ""}
                groupBy={(option) => option.Product_Category || ""} 
                getOptionLabel={(option) => option.Product_Name || ""}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Product Name"
                    margin="normal"
                    InputProps={{
                      ...params.InputProps,
                      endAdornment: (
                        <>
                          {isProductSearching ? <CircularProgress size={20} /> : null}
                          {params.InputProps.endAdornment}
                        </>
                      ),
                    }}
                    error={errors.product}
                  />
                )}
                onChange={(e, selectedProduct) => handleProductSelect(e, selectedProduct, index)}
                value={row.product}
                renderGroup={(params) => (
                  <div key={params.key}>
                    <div style={{ fontWeight: "bold", padding: "5px 10px" }}>{params.group}</div>
                    {params.children}
                  </div>
                )}
              />
            </TableCell>




                  <TableCell>
                    <TextField
                      value={row.description}
                      onChange={(e) => handleInputChange(index, 'description', e.target.value)}
                      fullWidth
                      multiline
                      size="small"
                      sx={{
                        marginTop: '5px',
                        maxHeight: '60px',
                        overflowY: 'auto',
                        resize: 'none',
                        "&::-webkit-scrollbar": {
                          width: "8px",
                        },
                        "&::-webkit-scrollbar-track": {
                          backgroundColor: "#f0f0f0",
                          borderRadius: "4px",
                        },
                        "&::-webkit-scrollbar-thumb": {
                          backgroundColor: "#006940",
                          borderRadius: "4px", 
                        },
                      }}
                    />
                  </TableCell>
                  <TableCell>
                    <TextField
                      type="number"
                      value={row.qty}
                      onChange={(e) => handleInputChange(index, 'qty', e.target.value)}
                      fullWidth
                      size="small"
                    />
                  </TableCell>
                  <TableCell>
                    <TextField
                      type="number"
                      value={row.price}
                      onChange={(e) => handleInputChange(index, 'price', e.target.value)}
                      fullWidth
                      size="small"
                    />
                  </TableCell>
                  <TableCell sx={{fontSize:'16px'}} >{row.total.toFixed(2)}</TableCell>
                  <TableCell>
                    <IconButton
                      color="error"
                      onClick={() => handleDeleteRow(index)}
                      disabled={rows.length === 1}
                    >
                      <Delete />
                    </IconButton>
                    {index === rows.length - 1 && (
                      <IconButton color="success" onClick={handleAddRow}>
                        <AddCircleOutlineIcon />
                      </IconButton>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>

        {/* Con Fee and Grand Total */}
        <Grid
          size={12}
          sx={{
            width: '100%',
            marginTop: 10,
            display: 'flex',
            justifyContent: 'space-around',
            gap: '20px',
          }}
        >
          <Grid size={4} sx={{ width: '70%' }}></Grid>
          <Grid
            size={4}
            sx={{
              width: '30%',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <Box sx={{ display: 'flex', flexDirection: 'row', marginLeft: 2 }}>
              <Typography sx={{ fontWeight: '600', color: '#666' }}>
                Sub Total
              </Typography>
              <Typography sx={{ fontSize: '16px', color: '#666', marginLeft: 22.5}}>
              {rows.reduce((total, row) => total + (parseFloat(row.subtotal) || 0), 0).toFixed(2)}
              </Typography>
            </Box>
             
            <Divider sx={{ marginTop: 1 }} orientation="horizontal" variant="middle" flexItem />

            <Box sx={{ display: 'flex', flexDirection: 'row', marginLeft: 2, marginTop: 1  }}>
              <Typography sx={{ fontWeight: '600', color: '#666' }}>
                Convenience Fee (3%)
              </Typography>
              <Typography sx={{ fontSize: '16px', color: '#666', marginLeft: 10 }}>
                {rows.reduce((total, row) => total + parseFloat(row.conFee || 0), 0).toFixed(2)}
              </Typography>
            </Box>

            <Divider sx={{ marginTop: 1 }} orientation="horizontal" variant="middle" flexItem />

            <Box sx={{ display: 'flex', flexDirection: 'row', marginLeft: 2, marginTop: 1 }}>
              <Typography sx={{ fontWeight: '600', color: '#666' }}>Grand Total</Typography>
              <Typography sx={{ fontSize: '16px', color: '#666', marginLeft: 20.4 }}>
                {rows.reduce((total, row) => total + parseFloat(row.gtotal || 0), 0).toFixed(2)}
              </Typography>
            </Box>
          </Grid>
        </Grid>
         {/* Buttons */}
        <Box sx={{marginTop: 8, display: 'flex',marginLeft:'20px',marginRight:'20px', justifyContent: 'space-between'}} >
          <Button
            variant="contained"
            color="error"
            size='large'
            sx={{  }}
            onClick={handleExit}
            startIcon={<Delete />}
          >
            Close
          </Button>
          <Button
            variant="contained"
            color="success"
            size='large'
            sx={{  }}
            onClick={handleSubmit}
            disabled={submitDisabled}
            endIcon={<SendIcon />}
          >
            Submit
          </Button>
          <Backdrop
            sx={(theme) => ({
              color: "#fff",
              zIndex: theme.zIndex.drawer + 1,
            })}
            open={open}
            onClick={handleClose}
          >
            <CircularProgress color="inherit" />
          </Backdrop>
        </Box>
      </Paper>
    </Box>
  );
};

export default LineItems;
