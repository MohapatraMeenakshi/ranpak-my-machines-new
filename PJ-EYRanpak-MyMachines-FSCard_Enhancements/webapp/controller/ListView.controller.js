sap.ui.define([
    "ranpak/wz/machinelist/controller/BaseController",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/m/Token"
],
    /**
     * @param {typeof sap.ui.core.mvc.Controller} Controller
     */
    function (BaseController, Filter, FilterOperator, Token) {
        "use strict";

        return BaseController.extend("ranpak.wz.machinelist.controller.ListView", {
            onInit: function () {
                var oComponent = this.getOwnerComponent();
                this._router = oComponent.getRouter();
                this._router.getRoute("ListView").attachPatternMatched(this._handleRouteMatched, this);
            },

            _handleRouteMatched: function (oEvent) {
                this.oI18n = this.getView().getModel("i18n").getResourceBundle();
                this.oFiltrKeys = ["SerialNumber", "LegacySerialNumber", "EquipmentDescription", "LocationID", "CustomerID"];

                const fnValidator = function (args) {
                    const text = args.text;
                    return new Token({ key: text, text: text });
                };
                this.byId("inputNewSerialNumber").addValidator(fnValidator);
                this.byId("inputLegacySerialNumber").addValidator(fnValidator);
            },

            onFilterClear: function (oEvent) {
                var oFiltrBar = this.getView().byId("idMyMachinesFB");
                var oFiltrCntrl = "";
                for (var i = 0; i < this.oFiltrKeys.length; i++) {
                    oFiltrCntrl = oFiltrBar.getControlByKey(this.oFiltrKeys[i]);
                    if (this.oFiltrKeys[i] === "SerialNumber" || this.oFiltrKeys[i] === "LegacySerialNumber") {
                        oFiltrCntrl.setTokens([]);
                    } else {
                        oFiltrCntrl.setSelectedKeys([]);
                    }
                }
                oFiltrBar.fireSearch();
            },

            onBeforeRebindTbl: function (oEvent) {
                var oFiltrBar = this.getView().byId("idMyMachinesFB");
                var oBindingParam = oEvent.getParameter("bindingParams");
                var oSlctQuery = oBindingParam.parameters.select
                oSlctQuery += ",CustomerDescription,LocationDescription,Currency";
                oBindingParam.parameters.select = oSlctQuery;

                var oSelctdFiltrs = oFiltrBar.getAllFiltersWithValues();
                for (var i = 0; i < oSelctdFiltrs.length; i++) {
                    this.formFiltersForTable(oBindingParam, oFiltrBar, oSelctdFiltrs[i]);
                }

                //HASH Check
                const oHashChanger = new sap.ui.core.routing.HashChanger();
                let sHash = oHashChanger.getHash();
                if (sHash) {
                    sHash = sHash.split("SearchString=")[1];

                    if (!sHash) {
                        return;
                    }
                    const oFilter1 = new Filter("SerialNumber", FilterOperator.Contains, sHash);
                    const oFilter2 = new Filter("LocationDescription", FilterOperator.Contains, sHash);
                    const oFilter3 = new Filter("LocationID", FilterOperator.Contains, sHash);

                    const aCombinedFilter = new Filter([oFilter1, oFilter2, oFilter3], false);
                    oBindingParam.filters.push(aCombinedFilter);

                    this.byId("inputNewSerialNumber").setTokens([new Token({ key: sHash, text: sHash })]);
                }
                //HASH Check
            },

            formFiltersForTable: function (oBindingParam, oFiltrBar, oSelctdFiltr) {
                var oFiltrKey = oSelctdFiltr.getName();
                var oFiltrControl = oFiltrBar.getControlByKey(oFiltrKey);
                var oFiltrVal = "",
                    oFiltrToBeApplied = "";

                switch (oFiltrKey) {
                    case "SerialNumber":
                        oFiltrVal = oFiltrControl.getTokens();
                        oFiltrToBeApplied = this.formMultiFiltrMdl(oFiltrVal, "SerialNumber", true);
                        break;
                    case "LegacySerialNumber":
                        oFiltrVal = oFiltrControl.getTokens();
                        oFiltrToBeApplied = this.formMultiFiltrMdl(oFiltrVal, "LegacySerialNumber", true);
                        break;
                    case "EquipmentDescription":
                        oFiltrVal = oFiltrControl.getSelectedKeys();
                        oFiltrToBeApplied = this.formMultiFiltrMdl(oFiltrVal, "EquipmentDescription", true);
                        break;
                    case "LocationID":
                        oFiltrVal = oFiltrControl.getSelectedKeys();
                        oFiltrToBeApplied = this.formMultiFiltrMdl(oFiltrVal, "LocationID", true);
                        break;
                    case "CustomerID":
                        oFiltrVal = oFiltrControl.getSelectedKeys();
                        oFiltrToBeApplied = this.formMultiFiltrMdl(oFiltrVal, "CustomerID", true);
                        break;
                    default:
                        break;
                }
                oBindingParam.filters.push(oFiltrToBeApplied);
            },

            formMultiFiltrMdl: function (oFiltrVal, oFiltrPath, isToken) {
                var oFilterArr = [],
                    oFilter = "";

                if (oFiltrVal.length > 0) {
                    var oVal = "";
                    var oOperator = "EQ";

                    for (var i = 0; i < oFiltrVal.length; i++) {
                        if (oFiltrPath === "SerialNumber" || oFiltrPath === "LegacySerialNumber") {
                            oOperator = "Contains";
                            oVal = oFiltrVal[i].getText()
                        } else {
                            oVal = oFiltrVal[i].toUpperCase();
                        }
                        oFilter = new Filter({
                            path: oFiltrPath,
                            operator: oOperator,
                            value1: oVal
                        });
                        oFilterArr.push(oFilter);
                    }
                }
                return (new Filter(oFilterArr));
            },

            onBeforeVariantFetch: function (oEvent) {
                var oSmtFilter = this.getView().byId("idMyMachinesFB");
                var oSlNoArr = [], oLSlNoArr = [];
                var oSlNoFld = oSmtFilter.getControlByKey("SerialNumber").getTokens();

                for (var i = 0; i < oSlNoFld.length; i++) {
                    oSlNoArr.push(oSlNoFld[i].getText());
                }
                var oLSlNoFld = oSmtFilter.getControlByKey("LegacySerialNumber").getTokens();
                for (var j = 0; j < oLSlNoFld.length; j++) {
                    oLSlNoArr.push(oLSlNoFld[j].getText());
                }

                oSmtFilter.setFilterData({
                    _CUSTOM: {
                        SerialNumber: oSlNoArr,
                        LegacySerialNumber: oLSlNoArr,
                        EquipmentDescription: oSmtFilter.getControlByKey("EquipmentDescription").getSelectedKeys(),
                        LocationID: oSmtFilter.getControlByKey("LocationID").getSelectedKeys(),
                        CustomerID: oSmtFilter.getControlByKey("CustomerID").getSelectedKeys()
                    }
                });
            },

            onVariantLoad: function (oEvent) {
                var oSmtFilter = this.getView().byId("idMyMachinesFB");
                var oSmtFilterData = oSmtFilter.getFilterData();
                var oCustomFieldData = oSmtFilterData["_CUSTOM"];

                var oSlNoTkn = [], oLSlNoTkn = [];
                for (var i = 0; i < (oCustomFieldData.SerialNumber).length; i++) {
                    oSlNoTkn.push(new Token({ key: oCustomFieldData.SerialNumber[i], text: oCustomFieldData.SerialNumber[i] }));
                    oSmtFilter.getControlByKey("SerialNumber").setTokens(oSlNoTkn);
                }
                for (var j = 0; j < (oCustomFieldData.LegacySerialNumber).length; j++) {
                    oLSlNoTkn.push(new Token({ key: oCustomFieldData.LegacySerialNumber[j], text: oCustomFieldData.LegacySerialNumber[j] }));
                    oSmtFilter.getControlByKey("LegacySerialNumber").setTokens(oLSlNoTkn);
                }

                oSmtFilter.getControlByKey("EquipmentDescription").setSelectedKeys(oCustomFieldData.EquipmentDescription);
                oSmtFilter.getControlByKey("LocationID").setSelectedKeys(oCustomFieldData.LocationID);
                oSmtFilter.getControlByKey("CustomerID").setSelectedKeys(oCustomFieldData.CustomerID);
            },

            onMyMachinesExport: function (oEvent) {
                var oFileName = "";
                oFileName = "My_Machines_" + new Date().toISOString();
                oEvent.getParameter("exportSettings").fileName = oFileName;
                this.formatExportList(oEvent);
            },

            formatExportList: function (oEvent) {
                var oWrkbk = oEvent.getParameter("exportSettings").workbook;
                var oWrkbkCols = oWrkbk.columns;
                oWrkbk.context = {
                    "sheetName": "My Machines"
                };

                for (var i = 0; i < oWrkbkCols.length; i++) {
                    switch (oWrkbkCols[i].label) {
                        case (this.oI18n).getText("columnDistributor"):
                            oWrkbkCols[i].property = ["CustomerDescription", "CustomerID"];
                            oWrkbkCols[i].template = "{0} ({1})";
                            break;
                        case (this.oI18n).getText("columnMachineDescription"):
                            oWrkbkCols[i].property = "EquipmentDescription";
                            break;
                        case (this.oI18n).getText("columnMachineType"):
                            oWrkbkCols[i].property = "MachineType";
                            break;
                        case (this.oI18n).getText("columnNewSerialNumber"):
                            oWrkbkCols[i].property = "SerialNumber";
                            break;
                        case (this.oI18n).getText("columnLegacySerialNumber"):
                            oWrkbkCols[i].property = "LegacySerialNumber";
                            break;
                        case (this.oI18n).getText("columnLocationName"):
                            oWrkbkCols[i].property = ["LocationDescription", "LocationID"];
                            oWrkbkCols[i].template = "{0} ({1})";
                            break;
                        case (this.oI18n).getText("columnStreet"):
                            oWrkbkCols[i].property = "LocationStreet";
                            break;
                        case (this.oI18n).getText("columnCity"):
                            oWrkbkCols[i].property = "LocationCity";
                            break;
                        case (this.oI18n).getText("columnPostalCode"):
                            oWrkbkCols[i].property = "LocationZipPostalCode";
                            break;
                        case (this.oI18n).getText("columnOrder"):
                            oWrkbkCols[i].property = "SalesOrder";
                            break;
                        case (this.oI18n).getText("columnVerificationDate"):
                            oWrkbkCols[i].type = sap.ui.export.EdmType.Date;
                            oWrkbkCols[i].property = "VerificationDate";
                            oWrkbkCols[i].format = "YYYY/MM/dd";
                            break;
                        case (this.oI18n).getText("columnInstallationDate"):
                            oWrkbkCols[i].type = sap.ui.export.EdmType.Date;
                            oWrkbkCols[i].property = "InstallationDate";
                            oWrkbkCols[i].format = "YYYY/MM/dd";
                            break;
                        case (this.oI18n).getText("columnUserFee"):
                            oWrkbkCols[i].property = "UserFee";
                            break;
                        case (this.oI18n).getText("columnStandardUserFee"):
                            oWrkbkCols[i].property = "StandardUserFee";
                            break;
                        case (this.oI18n).getText("columnDeviatedAmount"):
                            oWrkbkCols[i].property = "DeviatedAmount";
                            break;
                        case (this.oI18n).getText("columnCurrentUserFee"):
                            oWrkbkCols[i].property = "CurrentUserFee";
                            break;
                        default:
                            break;
                    }
                }
            }
        });
    });
