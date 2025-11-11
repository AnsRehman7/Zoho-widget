const AdmZip = require('adm-zip');
const fs = require('fs');

const dist = './dist';

// Function to get the formatted date (e.g., "5-Nov-24")
function getFormattedDate() {
  const date = new Date();
  const day = date.getDate();
  const month = date.toLocaleString('default', { month: 'short' }); // Short month name
  const year = date.getFullYear().toString().slice(-2); // Last two digits of the year
  return `${day}-${month}-${year}`;
}

async function createZipArchive() {
  const zip = new AdmZip();

  if (!fs.existsSync(dist)) {
    fs.mkdirSync(dist);
  }

  const formattedDate = getFormattedDate();
  const outputFile = `./dist/ansTest-${formattedDate}.zip`; // Adding the date to the filename
  zip.addLocalFolder('./build');
  zip.writeZip(outputFile);
  console.log(`Created ${outputFile} successfully`);
}

createZipArchive();
