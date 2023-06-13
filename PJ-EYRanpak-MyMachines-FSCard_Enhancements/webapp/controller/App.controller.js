sap.ui.define([
    "./BaseController",
    "sap/ui/export/Spreadsheet",
    "sap/ui/export/library",
    "sap/ui/model/Sorter",
    "sap/m/Token",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator"
], function (Controller, Spreadsheet, exportLibrary, Sorter, Token, Filter, FilterOperator,) {
    "use strict";

    const EdmType = exportLibrary.EdmType;

    return Controller.extend("ranpak.wz.machinelist.controller.App", {
        onInit: function () {

            this._addMultiInputValidator();
        },
        onBeforeRendering: function () {
            const oHashChanger = new sap.ui.core.routing.HashChanger();
            let sHash = oHashChanger.getHash(); 
            if(sHash){
                 sHash= sHash.split("SearchString=")[1];
             
                if(!sHash) return;
                this._FilterMachines(sHash);
            }
           
        },
        _FilterMachines: function (sSearchString) {

            const oFilter1 = new Filter("SerialNumber", FilterOperator.Contains, sSearchString);
            const oFilter2 = new Filter("LocationDescription", FilterOperator.Contains, sSearchString);
            const oFilter3 = new Filter("LocationID", FilterOperator.Contains, sSearchString);
            
            const aCombinedFilter = new Filter([oFilter1,oFilter2,oFilter3],false);
            const oTable = this.byId("tableMachines");
            oTable.getBinding("items").filter([aCombinedFilter]);

        },


        /**
		 * add MultiInput validator
		 * @private
		 */
        _addMultiInputValidator: function () {
            const fnValidator = function (args) {
                const text = args.text;
                return new Token({key: text, text: text});
            };

            this.byId("inputNewSerialNumber").addValidator(fnValidator);
            this.byId("inputLegacySerialNumber").addValidator(fnValidator);
        },

        /**
		 * event handler for filter search fired. Update master table filter bindings
		 * @public
		 * @param {sap.ui.base.Event} oEvent
		 */
        onFilterSearch: function (oEvent) {
            const aSelectionSet = oEvent.getParameter("selectionSet");
            const aFilters = [];
            let oFilter = null;
            for (let i = 0; i < aSelectionSet.length; i++) {
                oFilter = this._getFilterFromControl(aSelectionSet[i]);
                if (oFilter) {
                    aFilters.push(oFilter);
                }
            }
            const oTable = this.byId("tableMachines");
            if (! oTable) {
                return;
            }
            const oBinding = oTable.getBinding("items");
            if (aFilters.length > 0) {
                oBinding.filter(aFilters);
            } else {
                oBinding.filter([]);
            }
        },

        /**
		 * sort table
		 * @param {sap.ui.base.Event} oEvent event object
		 * @public
		 */
        onConfirmSort: function (oEvent) {
            const oSortItem = oEvent.getParameter("sortItem");
            const bSortDescending = oEvent.getParameter("sortDescending");
            const oTable = this.byId("tableMachines");
            if (! oTable) {
                return;
            }
            const oItemBinding = oTable.getBinding("items");
            oItemBinding.sort(new Sorter(oSortItem.getKey(), bSortDescending));
        },

        /**
		 * group table
		 * @param {sap.ui.base.Event} oEvent event object
		 * @public
		 */
        onConfirmGroup: function (oEvent) {
            const oSortItem = oEvent.getParameter("groupItem");
            const bSortDescending = oEvent.getParameter("sortDescending");
            const oTable = this.byId("tableMachines");
            if (! oTable) {
                return;
            }
            const oItemBinding = oTable.getBinding("items");
            oItemBinding.sort(new Sorter(oSortItem.getKey(), bSortDescending, true));
        },

        onSort: function () {
            this._showDialog("sort");
        },

        onGroup: function () {
            this._showDialog("group");
        },

        onSearchFilter: function () {
         
            this.byId("filterbar").search();
        },

        onClearFilter: function () {
            this.byId("inputNewSerialNumber").setTokens([]);
            this.byId("inputLegacySerialNumber").setTokens([]);
            this.byId("inputMachineDescs").setSelectedKeys([]);
            this.byId("inputLocations").setSelectedKeys([]);
            this.byId("inputDistributors").setSelectedKeys([]);
            this.onSearchFilter();
        },

        createColumnConfig: function () {
            const aCols = [];
            const oI18n = this.getResourceBundle();

          
            aCols.push({label: oI18n.getText("columnDistributor"), type: EdmType.String, property: "CustomerID"});
            aCols.push({label: oI18n.getText("columnDistributorDescription"), type: EdmType.String, property: "CustomerDescription"});
            aCols.push({label: oI18n.getText("columnMachineDescription"), type: EdmType.String, property: "EquipmentDescription"});
            aCols.push({label: oI18n.getText("columnMachineType"), type: EdmType.String, property: "MachineType"});
            aCols.push({label: oI18n.getText("columnNewSerialNumber"), type: EdmType.String, property: "SerialNumber"});
            aCols.push({label: oI18n.getText("columnLegacySerialNumber"), type: EdmType.String, property: "LegacySerialNumber"});
            aCols.push({label: oI18n.getText("columnLocation"), type: EdmType.String, property: "LocationID"});
            aCols.push({label: oI18n.getText("columnLocationName"), type: EdmType.String, property: "LocationDescription"});
            // aCols.push({label: oI18n.getText("columnAddress"), property: "Address", type: EdmType.String});
            aCols.push({label: oI18n.getText("columnStreet"), property: "LocationStreet", type: EdmType.String});
            aCols.push({label: oI18n.getText("columnCity"), property: "LocationCity", type: EdmType.String});
            aCols.push({label: oI18n.getText("columnPostalCode"), property: "LocationZipPostalCode", type: EdmType.String});
            aCols.push({label: oI18n.getText("columnOrder"), property: "SalesOrder", type: EdmType.String});
            aCols.push({label: oI18n.getText("columnVerificationDate"), property: "VerificationDate", type: EdmType.Date});
            aCols.push({label: oI18n.getText("columnInstallationDate"), property: "InstallationDate", type: EdmType.Date});
            aCols.push({label: oI18n.getText("columnUserFee"), property: "UserFee", type: EdmType.String});
            aCols.push({label: oI18n.getText("columnStandardUserFee"), property: "StandardUserFee", type: EdmType.Number,scale:2});
            aCols.push({label: oI18n.getText("columnDeviatedAmount"), property: "DeviatedAmount", type: EdmType.Number,scale:2});
            aCols.push({label: oI18n.getText("columnCurrentUserFee"), property: "CurrentUserFee", type: EdmType.Number,scale:2});
            aCols.push({label: oI18n.getText("labelCurrency"), property: "Currency", type: EdmType.String});


            return aCols;
        },

        onExport: function () {
            if (!this._oTable) {
                this._oTable = this.byId("tableMachines");
            }

            const oTable = this._oTable;
            const oRowBinding = oTable.getBinding("items");
            const aCols = this.createColumnConfig();

            const oSettings = {
                workbook: {
                    columns: aCols,
                    hierarchyLevel: "Level"
                },
                dataSource: oRowBinding,
                fileName: this.CONSTANT.EXPORT_FILE_NAME,
                worker: false // We need to disable worker because we are using a MockServer as OData Service
            };

            const oSheet = new Spreadsheet(oSettings);
            oSheet.build(). finally(function () {
                oSheet.destroy();
            });
        },

        onTableUpdate: function (oEvent) {
            var iCount = oEvent.getParameter("total");
            this.getView().getModel("AppModel").setProperty("/count", iCount);
        }

    });
});
