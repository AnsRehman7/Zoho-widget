import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
const root = ReactDOM.createRoot(document.getElementById('root'));
  // root.render(
  //   <React.StrictMode>
  //     <App />
  //   </React.StrictMode>
  // );

  window.ZOHO.embeddedApp.on("PageLoad", function (data) {
    window.zohoWidgetData = data;
    window.ZOHO.CRM.UI.Resize({
      height: "100%",
      width: "100%"
    }).then(function (response) {
      console.log("page load called", data);
      window.entity_id = data?.EntityId[0];
      console.log("page load called", window.entity_id);
      const root = ReactDOM.createRoot(document.getElementById('root'));
      root.render(
        <React.StrictMode>
          <App />
        </React.StrictMode>
      );
    }).catch(function (error) {
      console.log('Resize error: ', error);
    });
  });
  window.ZOHO.embeddedApp.init();
