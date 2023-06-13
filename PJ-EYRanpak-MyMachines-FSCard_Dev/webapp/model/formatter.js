sap.ui.define([
  "./constant",
  "sap/ui/core/format/DateFormat"
], function (CONSTANT, DateFormat) {
  const oDateFormatter = DateFormat.getDateInstance({pattern : "dd-MMM-YYYY" });
  const oTimeFormatter = DateFormat.getDateInstance({pattern : "dd-MMM-YYYY hh:mm" });
  return {
    getDateString: function (oDate) {
        if (!oDate) {
            oDate = new Date();
        }
        const itzOffset= oDate.getTimezoneOffset()*60000;
        const dAdustedDate= new Date(oDate.getTime()-itzOffset);
        return dAdustedDate;
		},
  };
});
