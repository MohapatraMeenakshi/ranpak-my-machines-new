sap.ui.define([
    "ranpak/wz/machinelist/controller/BaseController",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/m/Token",
    "sap/m/MessageToast",
    "sap/m/MessageBox",
    "sap/ui/core/Fragment",
    "sap/m/BusyDialog",
    "sap/ui/table/Column",
    "sap/m/Text",
    "sap/m/DatePicker",
    "sap/m/Input",
    "sap/ui/core/format/NumberFormat"
],
    /**
     * @param {typeof sap.ui.core.mvc.Controller} Controller
     */
    function (BaseController, Filter, FilterOperator, Token, MessageToast, MessageBox, Fragment, BusyDialog, Column, Text, DatePicker, Input, NumberFormat) {
        "use strict";

        return BaseController.extend("ranpak.wz.machinelist.controller.ListView", {
            onInit: function () {
                var oComponent = this.getOwnerComponent();
                this._router = oComponent.getRouter();
                this._router.getRoute("ListView").attachPatternMatched(this._handleRouteMatched, this);
                var localJsonModel = this.getOwnerComponent().getModel("localJsonModel");
                localJsonModel.setProperty("/isBulk", false);
                localJsonModel.setProperty("/isTransfer", false);
                localJsonModel.setProperty("/editableRows", {});
                this.busy = new BusyDialog();
            },

            _handleRouteMatched: async function (oEvent) {
                this.oBlkUpldMdl = this.getOwnerComponent().getModel("oBlkUpldMdl");
                this.oI18n = this.getView().getModel("i18n").getResourceBundle();
                this.oFiltrKeys = ["SerialNumber", "LegacySerialNumber", "EquipmentDescription", "LocationID", "CustomerID"];

                const fnValidator = function (args) {
                    const oText = args.text;
                    return new Token({ key: oText, text: oText });
                };
                this.byId("inputNewSerialNumber").addValidator(fnValidator);
                this.byId("inputLegacySerialNumber").addValidator(fnValidator);
                this.fetchLocations([]);
            },

            fetchLocations: function (oFilters) {
                var oMachineListMdl = this.getOwnerComponent().getModel();
                var oLocSrvModel = this.getOwnerComponent().getModel("oLocSrvModel");
                oMachineListMdl.read("/ZC_MyMachinesLocations", {
                    filters: oFilters,
                    success: function (oSuccess) {
                        oLocSrvModel.setSizeLimit(oSuccess.results.length);
                        oLocSrvModel.setProperty("/ZC_MyMachinesLocations", oSuccess.results);
                    },
                    error: function (oErr) {
                        MessageToast.show(oErr.message);
                    }
                });
            },

            onAfterRendering: function (oEvent) {
                let localJsonModel = this.getOwnerComponent().getModel("localJsonModel"),
                    oSingleMoveEndUserName = this?.byId("inputEndUserName"),
                    oSingleTransferEndUserName = this?.byId("transferEndUserName"),
                    isBulk = localJsonModel.getProperty("/isBulk");

                if (isBulk) {
                    let oSelectedRowEndUserName = oEvent?.getParameter("listItem")?.getCells()[6];
                    oSelectedRowEndUserName?.addDelegate({
                        onAfterRendering: function () {
                            let oInputField = oSelectedRowEndUserName?.$()?.find("input")[0];
                            $(oInputField)?.on("input", function (event) {
                                event?.preventDefault();
                                event?.stopImmediatePropagation();
                                let sValue = event?.target?.value;
                                oSelectedRowEndUserName?.getBinding("items")?.filter([
                                    new sap.ui.model.Filter(
                                        {
                                            path: "Description",
                                            operator: sap.ui.model.FilterOperator.Contains,
                                            value1: sValue
                                        }
                                    )
                                ]);
                                oSelectedRowEndUserName?.open();
                                oSelectedRowEndUserName?.setValue(sValue);
                            })
                        }
                    })
                } else {
                    oSingleMoveEndUserName?.addDelegate({
                        onAfterRendering: function () {
                            let oInputField = oSingleMoveEndUserName?.$()?.find("input")[0];
                            $(oInputField)?.on("input", function (event) {
                                event?.preventDefault();
                                event?.stopImmediatePropagation();
                                let sValue = event?.target?.value;
                                oSingleMoveEndUserName?.getBinding("items")?.filter([
                                    new sap.ui.model.Filter(
                                        {
                                            path: "Description",
                                            operator: sap.ui.model.FilterOperator.Contains,
                                            value1: sValue
                                        }
                                    )
                                ]);
                                oSingleMoveEndUserName?.open();
                                oSingleMoveEndUserName?.setValue(sValue);
                            })
                        }
                    })

                    oSingleTransferEndUserName?.addDelegate({
                        onAfterRendering: function () {
                            let oInputField = oSingleTransferEndUserName?.$()?.find("input")[0];
                            $(oInputField)?.on("input", function (event) {
                                event?.preventDefault();
                                event?.stopImmediatePropagation();
                                let sValue = event?.target?.value;
                                oSingleTransferEndUserName?.getBinding("items")?.filter([
                                    new sap.ui.model.Filter(
                                        {
                                            path: "Description",
                                            operator: sap.ui.model.FilterOperator.Contains,
                                            value1: sValue
                                        }
                                    )
                                ]);
                                oSingleTransferEndUserName?.open();
                                oSingleTransferEndUserName?.setValue(sValue);
                            })
                        }
                    })
                }
            },

            onFilterClear: function (oEvent) {
                var oFiltrBar = this.getView().byId("idMyMachinesFB"),
                    oFiltrCntrl = "";
                for (var i = 0; i < this.oFiltrKeys.length; i++) {
                    oFiltrCntrl = oFiltrBar.getControlByKey(this.oFiltrKeys[i]);
                    if (this.oFiltrKeys[i] === "SerialNumber" || this.oFiltrKeys[i] === "LegacySerialNumber") {
                        oFiltrCntrl.setTokens([]);
                    } else {
                        oFiltrCntrl.setSelectedKeys([]);
                    }
                }
                this.fetchLocations([]);
                oFiltrBar.fireSearch();
            },


            onBeforeRebindTbl: function (oEvent) {
                var localJsonModel = this.getOwnerComponent().getModel("localJsonModel"),
                    oFiltrBar = this.getView().byId("idMyMachinesFB"),
                    oBindingParam = oEvent.getParameter("bindingParams"),
                    oSlctQuery = oBindingParam.parameters.select;
                oSlctQuery += ",CustomerDescription,LocationDescription";
                oBindingParam.parameters.select = oSlctQuery;

                var oSelctdFiltrs = oFiltrBar.getAllFiltersWithValues();
                for (var i = 0; i < oSelctdFiltrs.length; i++) {
                    this.formFiltersForTable(oBindingParam, oFiltrBar, oSelctdFiltrs[i]);
                }
                localJsonModel.setProperty("/filterArr", oBindingParam.filters);
                const oHashChanger = new sap.ui.core.routing.HashChanger();
                let sHash = oHashChanger.getHash();
                if (sHash) {
                    sHash = sHash?.split("SearchString=")[1];

                    if (!sHash) {
                        return;
                    }
                    const oFilter1 = new Filter("SerialNumber", FilterOperator.Contains, sHash);
                    const oFilter2 = new Filter("LocationDescription", FilterOperator.Contains, sHash);
                    const oFilter3 = new Filter("LocationID", FilterOperator.Contains, sHash);

                    const oCombinedFilter = new Filter([oFilter1, oFilter2, oFilter3], false);
                    oBindingParam.filters.push(oCombinedFilter);

                    this.byId("inputNewSerialNumber").setTokens([new Token({ key: sHash, text: sHash })]);
                }
                var aGroupedFilters = oBindingParam.filters.map(f => {
                    if (f.aFilters) {
                        return {
                            aFilters: f.aFilters.map(inner => ({
                                sPath: inner.sPath,
                                sOperator: inner.sOperator,
                                oValue1: inner.oValue1
                            })),
                            _bMultiFilter: f.bAnd
                        };
                    } else {
                        return {
                            aFilters: [{
                                sPath: f.sPath,
                                sOperator: f.sOperator,
                                oValue1: f.oValue1
                            }],
                            _bMultiFilter: true
                        };
                    }
                });
                localJsonModel.setProperty("/filterArr", aGroupedFilters);
                
                //HASH Check End
            },
            onFilteredReqMovement: function (oTable) {
                var localJsonModel = this.getOwnerComponent().getModel("localJsonModel");
                var FilterTabMyMachine = localJsonModel.getProperty("/filterArr");
                var oBinding = oTable.getBinding("items");
                if (oBinding) {
                    oBinding.filter(FilterTabMyMachine);
                }
            },
            formFiltersForTable: function (oBindingParam, oFiltrBar, oSelctdFiltr) {
                var oFiltrKey = oSelctdFiltr.getName(),
                    oFiltrControl = oFiltrBar.getControlByKey(oFiltrKey),
                    oFiltrVal = "",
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
                    var oVal = "",
                        oOperator = "EQ";

                    for (var i = 0; i < oFiltrVal.length; i++) {
                        if (oFiltrPath === "SerialNumber" || oFiltrPath === "LegacySerialNumber") {
                            oOperator = "Contains";
                            oVal = oFiltrVal[i].getText()
                        } else {
                            oVal = oFiltrVal[i];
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
                var oSmtFilter = this.getView().byId("idMyMachinesFB"),
                    oSlNoArr = [], oLSlNoArr = [],
                    oSlNoFld = oSmtFilter.getControlByKey("SerialNumber").getTokens();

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
                var oSmtFilter = this.getView().byId("idMyMachinesFB"),
                    oSmtFilterData = oSmtFilter.getFilterData(),
                    oCustomFieldData = oSmtFilterData["_CUSTOM"],
                    oSlNoTkn = [], oLSlNoTkn = [];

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
            generateTblTmplt: function (columnName) {
                var that = this,
                    oUICntrl = "",
                    oCurrDt = new Date(),
                    oPriorDate = new Date(new Date().setDate(oCurrDt.getDate() - 60));
                if (columnName) {
                    if ((columnName.toUpperCase()).indexOf("DATE") !== -1) {
                        oUICntrl = new DatePicker({
                            "value": {
                                path: "oBlkUpldMdl>" + columnName,
                                formatter: this.validateDateFldBlk
                            },
                            "displayFormat": "YYYY/MM/dd",
                            "valueFormat": "YYYY-MM-dd",
                            change: function (oEvent) {
                                this.setValueState("None");
                                if (oEvent.getSource().getBindingContext("oBlkUpldMdl")) {
                                    oEvent.getSource().getBindingContext("oBlkUpldMdl").getObject()[oEvent.getSource().getBindingInfo("value").parts[0].path] = oEvent.getSource().getValue();
                                }
                            },
                            maxDate: oCurrDt,
                            minDate: oPriorDate
                        });
                        return oUICntrl;
                    } else if ((columnName.toUpperCase()).indexOf("#") !== -1 || (columnName.toUpperCase()).indexOf("NUMBER") !== -1) {
                        oUICntrl = new Input({
                            "value": {
                                path: "oBlkUpldMdl>" + columnName,
                                formatter: this.validateAlphaNumFldBlk
                            },
                            change: function (oEvent) {
                                var isValid = that.validateAlphaNumFld(oEvent);
                                if (isValid) {
                                    oEvent.getSource().setValueState("None");
                                } else {
                                    oEvent.getSource().setValueState("Error");
                                    oEvent.getSource().setValue(null);
                                }

                                if (oEvent.getSource().getBindingContext("oBlkUpldMdl")) {
                                    oEvent.getSource().getBindingContext("oBlkUpldMdl").getObject()[oEvent.getSource().getBindingInfo("value").parts[0].path] = oEvent.getSource().getValue();
                                }
                            }
                        });
                        return oUICntrl;
                    } else if ((columnName.toUpperCase()).indexOf("AMOUNT") !== -1 || (columnName.toUpperCase()).indexOf("PRICE") !== -1) {
                        oUICntrl = new Input({
                            "value": {
                                path: "oBlkUpldMdl>" + columnName,
                                formatter: this.validateAmntFldBlk
                            },
                            change: function (oEvent) {
                                var oVal = oEvent.getSource().getValue();
                                var oAmountFormat = NumberFormat.getCurrencyInstance({
                                    "currencyCode": false,
                                    "decimals": 2
                                });
                                var isValid = that.validateNumberFld(oEvent);
                                if (isValid) {
                                    oEvent.getSource().setValueState("None");
                                    oEvent.getSource().setValue(oAmountFormat.format(oVal));
                                } else {
                                    oEvent.getSource().setValueState("Error");
                                    oEvent.getSource().setValue(null);
                                }

                                if (oEvent.getSource().getBindingContext("oBlkUpldMdl")) {
                                    oEvent.getSource().getBindingContext("oBlkUpldMdl").getObject()[oEvent.getSource().getBindingInfo("value").parts[0].path] = oEvent.getSource().getValue();
                                }
                            }
                        });
                        return oUICntrl;
                    } else if ((columnName.toUpperCase()).indexOf("NAME") !== -1) {
                        oUICntrl = new Input({
                            "value": {
                                path: "oBlkUpldMdl>" + columnName
                            },
                            change: function (oEvent) {
                                var oVal = oEvent.getSource().getValue();
                                if (oEvent.getSource().getBindingContext("oBlkUpldMdl")) {
                                    oEvent.getSource().getBindingContext("oBlkUpldMdl").getObject()[oEvent.getSource().getBindingInfo("value").parts[0].path] = oVal;
                                }
                            }
                        });
                        return oUICntrl;
                    } else {
                        oUICntrl = new Input({
                            "value": {
                                path: "oBlkUpldMdl>" + columnName,
                                formatter: this.validateAlphaNumFldBlk
                            },
                            change: function (oEvent) {
                                var isValid = that.validateAlphaNumFld(oEvent);
                                if (isValid) {
                                    oEvent.getSource().setValueState("None");
                                } else {
                                    oEvent.getSource().setValueState("Error");
                                    oEvent.getSource().setValue(null);
                                }

                                if (oEvent.getSource().getBindingContext("oBlkUpldMdl")) {
                                    oEvent.getSource().getBindingContext("oBlkUpldMdl").getObject()[oEvent.getSource().getBindingInfo("value").parts[0].path] = oEvent.getSource().getValue();
                                }
                            }
                        });
                        return oUICntrl;
                    }
                } else {
                    oUICntrl = new Input({
                        "value": {
                            path: "oBlkUpldMdl>" + columnName,
                            formatter: this.validateAlphaNumFldBlk
                        },
                        change: function (oEvent) {
                            var isValid = that.validateAlphaNumFld(oEvent);
                            if (isValid) {
                                oEvent.getSource().setValueState("None");
                            } else {
                                oEvent.getSource().setValueState("Error");
                                oEvent.getSource().setValue(null);
                            }

                            if (oEvent.getSource().getBindingContext("oBlkUpldMdl")) {
                                oEvent.getSource().getBindingContext("oBlkUpldMdl").getObject()[oEvent.getSource().getBindingInfo("value").parts[0].path] = oEvent.getSource().getValue();
                            }
                        }
                    });
                    return oUICntrl;
                }
            },

            onAttachmentUpload: function (oEvent) {
                var oUploadedFiles = oEvent.getSource().oFileUpload.files,
                    oAttachmentMdl = this.getOwnerComponent().getModel("oAttachmentMdl"),
                    oAttachmentsMdlDt = oAttachmentMdl.getProperty("/results");
                this.formAttachments(oUploadedFiles, oAttachmentMdl, oAttachmentsMdlDt);
            },

            formAttachments: function (oUploadedFiles, oAttachmentMdl, oAttachmentsMdlDt) {
                var oFileName = "",
                    oFileSize = "",
                    oFileSizeBytes = "",
                    oType = "",
                    oDocCount = 0;
                for (var i = 0; i < oUploadedFiles.length; i++) {
                    oFileName = oUploadedFiles[i].name;
                    oFileSizeBytes = (oUploadedFiles[i].size);
                    oFileSize = (oUploadedFiles[i].size) / (1024 * 1024);
                    oFileSize = parseFloat(oFileSize.toFixed(2));
                    oType = oFileName.substring(oFileName.lastIndexOf('.') + 1, oFileName.length) || oFileName;
                    oType = oType.toUpperCase();
                    // if (oType === "XLSX" || oType === "XLS" || oType === "CSV" || oType === "PNG" || oType === "JPEG" || oType === "JPG" || oType ===
                    //     "PDF" || oType === "DOCX" || oType === "DOC" || oType === "TXT" || oType === "PPTX" || oType === "PPT" ||
                    //     oType === "MSG" || oType === "EML") {
                    //     for (var j = 0; j < oAttachmentsMdlDt.length; j++) {
                    //         oDocCount += oAttachmentsMdlDt[j].FilesizeMB;
                    //     }
                    //     oDocCount += oFileSize;
                    //     if (oDocCount > 50) {
                    //         MessageToast.show((this.oI18n).getResourceBundle().getText("DOC_SIZE_ERROR"));
                    //     } else {
                    //         this.updateAttachmentsModel(oUploadedFiles[i], oAttachmentMdl, oAttachmentsMdlDt, oFileName, oFileSizeBytes, oFileSize,
                    //             oType);
                    //     }
                    // } else {
                    //     MessageToast.show((this.oI18n).getResourceBundle().getText("SUPPORTED_DOC"));
                    // }
                }
            },
            Ondownloadfn: function () {
                var oView = this.getView(),
                    that = this;
                if (!this.byId("idMymachineMovement")) {
                    Fragment.load({
                        id: oView.getId(),
                        name: "ranpak.wz.machinelist.fragment.machinemovement",
                        controller: this
                    }).then(function (oDialog) {
                        oView.addDependent(oDialog);
                        oDialog.open();
                        that.oNodeWizard = oView.byId("idNodeWizard");
                        that.oMoveTWizard = oView.byId("node");
                        that.omyMachineWizard = oView.byId("myMachineWizard");
                        that.oFillingForm = oView.byId("fillingForm");
                        that.idDwnldTmpltWizStp = oView.byId("idDwnldTmpltWizStp");
                        that.oUpldTmpltWizStp = oView.byId("idUpldTmpltWizStp");
                        that.oReviewWizStp = oView.byId("idReviewWizStp");
                        that.oAttachUpldWizStp = oView.byId("idAttachUpldWizStp");

                        var oMyRebatesPg = oView.byId("idMyRebatesPg"),
                            oMyRebatesTbl = oView.byId("idMyRebatesTbl");
                        let oTable = that.byId("mymachinetabledata");
                        that.onFilteredReqMovement(oTable);
                        that.onAfterRendering();
                    });
                } else {
                    this.byId("idMymachineMovement").open();
                    let oTable = that.byId("mymachinetabledata");
                    that.onFilteredReqMovement(oTable);
                    this.resetBlkClmWiz();
                    this.onAfterRendering();
                }



            },
            onOpeningMV: function () {
                var oView = this.getView(),
                    that = this;
                if (!this.byId("idMymachineVerification")) {
                    Fragment.load({
                        id: oView.getId(),
                        name: "ranpak.wz.machinelist.fragment.machineVerification",
                        controller: this
                    }).then(function (oDialog) {
                        oView.addDependent(oDialog);
                        oDialog.open();
                        let oTable = that.byId("Vermachinetabledata");
                        that.onFilteredReqMovement(oTable);
                    });
                } else {
                    this.byId("idMymachineVerification").open();
                    let oTable = that.byId("Vermachinetabledata");
                    that.onFilteredReqMovement(oTable);
                    this.resetBlkClmWizVerify();
                }
            },

            onVerifyTableRowData: async function (oEvent) {
                let localJsonModel = this.getOwnerComponent().getModel("localJsonModel"),
                    oSelectedDataVerify = oEvent.getSource().getSelectedContextPaths(),
                    oMachineTable = this.byId("Vermachinetabledata"),
                    oBlkSubmitBtn = this.getView().byId("idSelectNxt"),
                    oSelectedItems = oMachineTable?.getSelectedItems();
                if (oSelectedItems?.length) {
                    oBlkSubmitBtn?.setEnabled(true);
                } else {
                    oBlkSubmitBtn?.setEnabled(false);
                }
                if (oMachineTable) {
                    let oSelectedRowData = oMachineTable?.getSelectedItem()?.getBindingContext()?.getObject();
                    localJsonModel.setProperty("/selectedRow", oSelectedRowData);
                }
                if (oSelectedDataVerify?.length) {
                    localJsonModel.setProperty("/switchNextBtnEnable", true);
                    localJsonModel.setProperty("/isClickedRow", true);

                } else {
                    localJsonModel.setProperty("/switchNextBtnEnable", false);
                }
                localJsonModel.setProperty("/isStepSubmitEnabled", true);
            },
            onSingleBulkSwitchChange: function (oEvent) {
                var oI18n = this.getOwnerComponent().getModel("i18n").getResourceBundle(),
                    bState = oEvent.getParameter("state"),
                    oWizard = this.byId("idNodeWizard"),
                    aWizardSteps = oWizard.getSteps(),
                    localJsonModel = this.getOwnerComponent().getModel("localJsonModel"),
                    isMove = localJsonModel.getProperty("/isMove"),
                    isTransfer = localJsonModel.getProperty("/isTransfer"),
                    isClickedRow = localJsonModel.getProperty("/isClickedRow"),
                    isDwnldTemp = localJsonModel.getProperty("/isDwnldTemp"),
                    that = this,
                    oTable;
                this.fnResetFieldsSingleScenarioMove();
                this.fnResetFieldsSingleScenarioTransfer();
                this.fnResetTableFieldsBulk();

                if (bState) {
                    oTable = that.byId("MyMachineTableBulk");

                } else {
                    oTable = that.byId("mymachinetabledata");
                }
                this.onFilteredReqMovement(oTable);
                function helperSingleBulk() {
                    localJsonModel.setProperty("/isStepSubmitEnabled", false);
                    if (bState) {
                        localJsonModel.setProperty("/isBulk", true);
                        that.omyMachineWizard.setTitle(that.oI18n.getText("WIZ_STEP_2_BLK"));
                        that.resetBulkMachineTable();
                    } else {
                        localJsonModel.setProperty("/isBulk", false);
                        that.omyMachineWizard.setTitle(that.oI18n.getText("WIZ_STEP_2_SINGLE"));
                        that.oFillingForm.setTitle(that.oI18n.getText("WIZ_STEP_3_SINGLE"));
                        that.resetMachineTable();
                    }
                    if (isMove || isTransfer) {
                        (that.oNodeWizard).setCurrentStep(that.omyMachineWizard);
                    }

                }

                if (isClickedRow || isDwnldTemp) {
                    MessageBox.warning(that.oI18n.getText("ChangeCurrReq"), {
                        actions: ["OK", MessageBox.Action.CANCEL],
                        emphasizedAction: "OK",
                        onClose: (sAction) => {
                            if (sAction === "OK") {
                                helperSingleBulk();
                                localJsonModel.setProperty("/isClickedRow", false);
                                localJsonModel.setProperty("/isDwnldTemp", false);
                            } else if (sAction === MessageBox.Action.CANCEL) {
                                oEvent.getSource().setState(!bState);
                            }
                        }
                    });
                } else {
                    helperSingleBulk();
                    localJsonModel.setProperty("/isClickedRow", false);
                    localJsonModel.setProperty("/isDwnldTemp", false);
                }


            },
            onDwnldTemplt: function () {
                var localJsonModel = this.getOwnerComponent().getModel("localJsonModel");
                // var oPath = this.getAppModulePath() + "/artifacts/MyMachine_Bulk_Template.xlsx";
                sap.m.URLHelper.redirect(oPath, true);
                localJsonModel.setProperty("/isDwnldTemp", true);
                (this.oNodeWizard).setCurrentStep(this.oFillingForm);
            },
            onUpldTemplt: function (oEvent) {
                var localJsonModel = this.getOwnerComponent().getModel("localJsonModel"),
                    oUploadedFile = oEvent.getSource().oFileUpload.files[0];
                this.resetAttachMdl();
                var oBlkSubmitBtn = this.getView().byId("idBlkNextBtn");
                oBlkSubmitBtn.setEnabled(false);
                this.oParseExcel(oUploadedFile);
                localJsonModel.setProperty("/switchNextBtnEnable", true);
            },

            oParseExcel: function (oUploadedFile) {
                var that = this,
                    oExcelDt = {},
                    oWS = "";
                var localJsonModel = this.getOwnerComponent().getModel("localJsonModel");
                if (oUploadedFile && window.FileReader) {
                    var oReader = new FileReader();
                    oReader.onload = function (e) {
                        // var data = e.target.result;
                        // var workbook = XLSX.read(data, {
                        //     type: "binary"
                        // });
                        workbook.SheetNames.forEach(function (sheetName) {
                            oWS = workbook.Sheets[sheetName];
                            // oExcelDt = XLSX.utils.sheet_to_row_object_array(oWS);
                        });

                        if (oExcelDt.length > 0) {
                            that.setExcelDtToTbl(oWS, oExcelDt);
                            that.generateTable();
                            (that.oNodeWizard).setCurrentStep(that.oReviewWizStp);
                            localJsonModel.setProperty("/isStepSubmitEnabled", true);
                            that.upldTmpltToAttachMdl(oUploadedFile);
                        } else {
                            MessageBox.error(that.oI18n.getText("UPLOAD_FILE_EMPTY"));
                            (that.oNodeWizard).setCurrentStep(that.oUpldTmpltWizStp);
                            (that.oBusyDialog).close();
                        }
                    };
                    oReader.readAsBinaryString(oUploadedFile);
                }
            },
            setExcelDtToTbl: function (oWS, oExcelDt) {
                const oTBlHdr = []
                // const columnCount = XLSX.utils.decode_range(oWS['!ref']).e.c + 1
                // for (let i = 0; i < columnCount; ++i) {
                //     if (oWS[XLSX.utils.encode_col(i) + 1]) {
                //         oTBlHdr[i] = oWS[XLSX.utils.encode_col(i) + 1].v;
                //     }
                // }
                this.oBlkUpldMdl.setProperty("/columns", oTBlHdr);
                this.oBlkUpldMdl.setProperty("/rows", oExcelDt);
            },
            generateTable: function () {
                var that = this,
                    oBlkUpldTbl = this.getView().byId("idBlkUpldTbl");
                oBlkUpldTbl.bindColumns("oBlkUpldMdl>/columns", function (sId, oContext) {
                    var oColumnName = oContext.getObject();
                    if (oColumnName && oColumnName.indexOf("/") !== -1) {
                        oColumnName = oColumnName.split("/")[0];
                    }
                    var oTmplt = that.generateTblTmplt(oColumnName);
                    return new Column({
                        label: oColumnName,
                        template: oTmplt,
                        width: "12rem",
                        tooltip: oColumnName,
                        sortProperty: oColumnName,
                        filterProperty: oColumnName
                    });
                });
                oBlkUpldTbl.bindRows("oBlkUpldMdl>/rows");
            },
            resetBlkClmWiz: function () {
                (this.oBlkRbtClmWiz)?.setCurrentStep(this.idDwnldTmpltWizStp);
                var oBlkSubmitBtn = this.getView().byId("idBlkSubmitBtn");
                oBlkSubmitBtn?.setEnabled(false);
                this.resetAttachMdl();
            },
            resetBlkClmWizVerify: function () {
                var oBlkSubmitBtn = this.getView().byId("idSelectNxt");
                oBlkSubmitBtn?.setEnabled(false);
            },
            onsubmission: function () {
                var localJsonModel = this.getOwnerComponent().getModel("localJsonModel");
                localJsonModel.setProperty("/switchNextBtnEnable", false);
                if (!this.machinefragment) {
                    this.machinefragment = sap.ui.xmlfragment("ranpak.wz.machinelist.fragment.machinemovement", this);
                    this.getView().addDependent(this.machinefragment);
                }
                this.machinefragment.open();
            },
            resetMachineTable: function () {
                var oTable = this.byId("mymachinetabledata");
                if (oTable) {
                    var oRows = oTable?.getItems();

                    oRows?.forEach(function (oRow) {
                        oRow?.setSelected(false);
                    });

                    oTable?.invalidate();
                }
            },
            oncancel: function () {
                let that = this;
                MessageBox.warning(that.oI18n.getText("CancelReq"), {
                    actions: ["OK", MessageBox.Action.CANCEL],
                    emphasizedAction: "OK",
                    onClose: (sAction) => {
                        if (sAction === "OK") {
                            that.resetMyMachine();
                            that.fnResetFieldsSingleScenarioMove();
                            that.fnResetFieldsSingleScenarioTransfer();
                            that.fnResetTableFieldsBulk();
                            that.byId("idMymachineMovement").close();

                        } else {
                        }
                    },
                    dependentOn: this.getView()
                });
            },
            onCancelVerify: function () {
                let that = this;
                MessageBox.warning(that.oI18n.getText("CancelReq"), {
                    actions: ["OK", MessageBox.Action.CANCEL],
                    emphasizedAction: "OK",
                    onClose: (sAction) => {
                        if (sAction === "OK") {
                            that.resetMyMachineVerify();
                            this.byId("idMymachineVerification").close();
                        } else {
                        }
                    },
                    dependentOn: this.getView()
                });
            },

            resetMyMachineVerify: function () {
                var oTable = this.byId("Vermachinetabledata");
                if (oTable) {
                    var oRows = oTable.getItems();

                    oRows.forEach(function (oRow) {
                        oRow.setSelected(false);
                    });

                    oTable.invalidate();
                }
            },

            resetMyMachine: function () {
                var oI18n = this.getOwnerComponent().getModel("i18n").getResourceBundle();
                let localJsonModel = this.getOwnerComponent().getModel("localJsonModel");
                localJsonModel.setProperty("/switchNextBtnEnable", false);
                this.byId("machineMoveSwitch").setState(false);
                this.byId("machineTransferSwitch").setState(false);
                this.byId("singleBulkSwitch").setState(false);
                localJsonModel.setProperty("/isMove", false);
                localJsonModel.setProperty("/isTransfer", false);
                localJsonModel.setProperty("/isClickedRow", false);
                localJsonModel.setProperty("/isDwnldTemp", false);
                localJsonModel.setProperty("/isStepSubmitEnabled", false);
                localJsonModel.setProperty("/isBulk", false);
                let isbulk = localJsonModel.getProperty("/isBulk");
                if (!isbulk) {
                    this.omyMachineWizard.setTitle(this.oI18n.getText("WIZ_STEP_2_SINGLE"));
                    this.oFillingForm.setTitle(this.oI18n.getText("WIZ_STEP_3_SINGLE"));
                }
                (this.oNodeWizard).setCurrentStep(this.oMoveTWizard);

            },

            onSwitchMove: function (oEvent) {
                var oSwitchState = oEvent.getSource().getState(),
                    localJsonModel = this.getOwnerComponent().getModel("localJsonModel"),
                    oSecondSwitch = this.byId("machineTransferSwitch").getState(),
                    oBulkSwitch = this.byId("singleBulkSwitch").getState(),
                    isClickedRow = localJsonModel.getProperty("/isClickedRow"),
                    that = this;

                this.fnResetFieldsSingleScenarioMove();
                this.fnResetFieldsSingleScenarioTransfer();
                this.fnResetTableFieldsBulk();

                if (isClickedRow) {
                    sap.m.MessageBox.warning(that.oI18n.getText("ProceedReq"), {
                        actions: ["OK", MessageBox.Action.CANCEL],
                        emphasizedAction: "OK",
                        onClose: (sAction) => {
                            if (sAction === "OK") {
                                localJsonModel.setProperty("/isClickedRow", false);
                                localJsonModel.setProperty("/isDwnldTemp", false);

                                if (oSwitchState) {
                                    localJsonModel.setProperty("/isMove", true);
                                    localJsonModel.setProperty("/isMoveSwitch", true);
                                    localJsonModel.setProperty("/isTransfer", false);
                                    this.byId("machineTransferSwitch").setState(false);
                                    this.oNodeWizard.setCurrentStep(this.omyMachineWizard);
                                } else {
                                    localJsonModel.setProperty("/isMove", false);
                                }

                                if (!oSwitchState && !oSecondSwitch) {
                                    this.oNodeWizard.setCurrentStep(this.oMoveTWizard);
                                }

                                localJsonModel.setProperty("/isStepSubmitEnabled", false);

                                if (oBulkSwitch) {
                                    this.resetBulkMachineTable();
                                } else {
                                    this.resetMachineTable();
                                }
                            } else {
                                if (oSwitchState) {
                                    this.byId("machineMoveSwitch").setState(false);
                                    this.byId("machineTransferSwitch").setState(true);

                                } else {
                                    this.byId("machineMoveSwitch").setState(true);
                                    this.byId("machineTransferSwitch").setState(false);
                                }
                            }
                        }
                    });
                } else {
                    localJsonModel.setProperty("/isClickedRow", false);
                    localJsonModel.setProperty("/isDwnldTemp", false);

                    if (oSwitchState) {
                        localJsonModel.setProperty("/isMove", true);
                        localJsonModel.setProperty("/isMoveSwitch", true);
                        localJsonModel.setProperty("/isTransfer", false);
                        this.byId("machineTransferSwitch").setState(false);
                        this.oNodeWizard.setCurrentStep(this.omyMachineWizard);
                    } else {
                        localJsonModel.setProperty("/isMove", false);
                    }

                    if (!oSwitchState && !oSecondSwitch) {
                        this.oNodeWizard.setCurrentStep(this.oMoveTWizard);
                    }

                    localJsonModel.setProperty("/isStepSubmitEnabled", false);

                    if (oBulkSwitch) {
                        this.resetBulkMachineTable();
                    } else {
                        this.resetMachineTable();
                    }
                }
            },
            onSwitchTransfer: function (oEvent) {
                var oSwitchTransfer = oEvent.getSource().getState(),
                    oFirstSwitch = this.byId("machineMoveSwitch").getState(),
                    localJsonModel = this.getOwnerComponent().getModel("localJsonModel"),
                    oBulkSwitch = this.byId("singleBulkSwitch").getState(),
                    isClickedRow = localJsonModel.getProperty("/isClickedRow"),
                    that = this;

                const oTable = this.byId("MyMachineTableBulk");

                this.fnResetFieldsSingleScenarioMove();
                this.fnResetFieldsSingleScenarioTransfer();
                this.fnResetTableFieldsBulk();

                if (isClickedRow) {
                    sap.m.MessageBox.warning(that.oI18n.getText("ProceedReq"), {
                        actions: [sap.m.MessageBox.Action.OK, sap.m.MessageBox.Action.CANCEL],
                        onClose: (sAction) => {
                            if (sAction === sap.m.MessageBox.Action.OK) {
                                localJsonModel.setProperty("/isClickedRow", false);
                                localJsonModel.setProperty("/isDwnldTemp", false);
                                if (oSwitchTransfer) {

                                    this.byId("machineMoveSwitch").setState(false);
                                    (this.oNodeWizard).setCurrentStep(this.omyMachineWizard);
                                    localJsonModel.setProperty("/isTransfer", true);
                                    localJsonModel.setProperty("/isMove", false);
                                } else {
                                    localJsonModel.setProperty("/isTransfer", false);
                                }
                                if (oSwitchTransfer == false && oFirstSwitch == false) {
                                    (this.oNodeWizard).setCurrentStep(this.oMoveTWizard);

                                }
                                localJsonModel.setProperty("/isStepSubmitEnabled", false);
                                if (oBulkSwitch) {
                                    this.resetBulkMachineTable();
                                } else {
                                    this.resetMachineTable();
                                }
                            }
                            else {
                                if (oSwitchTransfer) {
                                    this.byId("machineMoveSwitch").setState(true);
                                    this.byId("machineTransferSwitch").setState(false);
                                } else {
                                    this.byId("machineMoveSwitch").setState(false);
                                    this.byId("machineTransferSwitch").setState(true);

                                }
                            }
                        }
                    });
                } else {
                    localJsonModel.setProperty("/isClickedRow", false);
                    localJsonModel.setProperty("/isDwnldTemp", false);
                    if (oSwitchTransfer) {

                        this.byId("machineMoveSwitch").setState(false);
                        (this.oNodeWizard).setCurrentStep(this.omyMachineWizard);
                        localJsonModel.setProperty("/isTransfer", true);
                        localJsonModel.setProperty("/isMove", false);
                    } else {
                        localJsonModel.setProperty("/isTransfer", false);
                    }
                    if (oSwitchTransfer == false && oFirstSwitch == false) {
                        (this.oNodeWizard).setCurrentStep(this.oMoveTWizard);

                    }
                    localJsonModel.setProperty("/isStepSubmitEnabled", false);
                    if (oBulkSwitch) {
                        this.resetBulkMachineTable();
                    } else {
                        this.resetMachineTable();
                    }
                }

            },

            onSelectBulkEndUserNo: function (oEvent) {
                let oVal = oEvent?.getSource()?.getSelectedKey(),
                    localJsonModel = this.getOwnerComponent().getModel("localJsonModel"),

                    endUserName = oEvent?.getParameter("selectedItem")?.getText();

                if (oVal && endUserName) {
                    let selectedRow = oEvent.getSource().getParent();
                    let cells = selectedRow.getCells();
                    cells[6]?.setValue(endUserName);
                    cells[6]?.setValueState("None");
                    cells[7]?.setSelectedKey(oVal);
                    cells[7]?.setValueState("None");
                    let rowContext = selectedRow.getBindingContext();
                    if (rowContext) {
                        localJsonModel.setProperty(rowContext.getPath() + "/text", endUserName);
                        localJsonModel.setProperty(rowContext.getPath() + "/key", oVal);
                       
                    }
                }
            },
            onSelectBulkEndUserName: function (oEvent) {
                let oVal = oEvent?.getSource()?.getValue(),
                    localJsonModel = this.getOwnerComponent().getModel("localJsonModel"),

                    oEndUserNo = oEvent?.getSource()?.getSelectedKey();

                if (oVal && oEndUserNo) {
                    let selectedRow = oEvent.getSource().getParent();
                    let cells = selectedRow.getCells();

                    cells[7]?.setSelectedKey(oEndUserNo);
                    cells[6]?.setValue(oVal);
                    cells[6]?.setValueState("None");
                    cells[7]?.setValueState("None");
                    let rowContext = selectedRow.getBindingContext();
                    if (rowContext) {
                        localJsonModel.setProperty(rowContext.getPath() + "/key", oEndUserNo);
                        localJsonModel.setProperty(rowContext.getPath() + "/additionalText", oVal);
                    }
                }
            },

            fnResetFieldsSingleScenarioMove: function () {
                let that = this,
                    oFieldsMappingId = [
                        {
                            fieldId: "inputEndUserNo"
                        },
                        {
                            fieldId: "inputEndUserName"
                        },
                        {
                            fieldId: "idDateOfMove"
                        },
                        {
                            fieldId: "comments"
                        }

                    ]
                oFieldsMappingId?.map(item => {
                    if (item?.fieldId == "inputEndUserNo") {
                        this?.byId(item?.fieldId)?.setSelectedKey(null);
                    }
                    if (item?.fieldId == "inputEndUserName") {
                        this?.byId(item?.fieldId)?.setSelectedKey(null);
                    }
                    this?.byId(item?.fieldId)?.setValue(null);
                    this?.byId(item?.fieldId)?.setValueState("None");
                });
            },

            fnResetFieldsSingleScenarioTransfer: function () {
                let that = this,
                    oFieldsMappingId = [
                        {
                            fieldId: "distributorName"
                        },
                        {
                            fieldId: "distributorAddress"
                        },
                        {
                            fieldId: "distributorState"
                        },
                        {
                            fieldId: "distributorCountry"
                        },
                        {
                            fieldId: "newEndUserDropdown2"
                        },
                        {
                            fieldId: "idDateOfTransfer"
                        },
                        {
                            fieldId: "commentsInput"
                        },
                        {
                            fieldId: "inputTransferEndUserNo"
                        },
                        {
                            fieldId: "transferEndUserName"
                        }
                    ]
                oFieldsMappingId?.map(item => {
                    if (item?.fieldId == "inputTransferEndUserNo") {
                        this?.byId(item?.fieldId)?.setSelectedKey(null);
                    }
                    if (item?.fieldId == "transferEndUserName") {
                        this?.byId(item?.fieldId)?.setSelectedKey(null);
                    }
                    this?.byId(item?.fieldId)?.setValue(null);
                    this?.byId(item?.fieldId)?.setValueState("None");
                })
            },

            fnCheckCorrectDate: function (oVal) {
                const oDate = new Date(oVal);
                return oDate instanceof Date && !isNaN(oDate);
            },

            fnChangeDatePicker: function (oEvent) {
                let oVal = oEvent?.getSource()?.getValue(),
                    oDatePicker = this.byId("idDatePicker"),
                    that = this;
                if (oVal && this.fnCheckCorrectDate(oVal)) {
                    oEvent?.getSource()?.setValueState("None");
                    oEvent?.getSource()?.setValueStateText("");
                } else {
                    oDatePicker.setValueState("Error");
                    oDatePicker.setValue(null);
                    oDatePicker.setValueStateText(that.oI18n.getText("DateFormat"));
                    sap.m.MessageToast.show(that.oI18n.getText("DateMandate"));
                }
            },

            fnCheckMandatDatePicker: function (datePickerId) {
                let oDatePicker = this.byId(datePickerId),
                    that = this,
                    oDateValue = oDatePicker.getDateValue();
                if (!oDateValue) {
                    oDatePicker.setValueState("Error");
                    oDatePicker.setValueStateText(that.oI18n.getText("DateReq"));
                    return false;
                }
                return true;
            },

            fnLiveCheckEndUserNoSingleTransfer: function (oEvent) {
                this.fnLiveCheckFieldName(oEvent);
                let oSelectedKey = oEvent?.getSource()?.getSelectedKey();
                if (!oSelectedKey) {
                    this.byId("transferEndUserName")?.setValue(null);
                    this.byId("transferEndUserName")?.setSelectedKey(null);
                    this.byId("transferEndUserName")?.setValueState("Error");
                }
            },

            fnLiveCheckEndUserNameSingleMove: function (oEvent) {
                this.fnLiveCheckField(oEvent);
                let oSelectedKey = oEvent?.getSource()?.getSelectedKey();
                if (!oSelectedKey) {
                    this.byId("inputEndUserNo")?.setValue(null);
                    this.byId("inputEndUserNo")?.setSelectedKey(null);
                    this.byId("inputEndUserNo")?.setValueState("Error");
                }
            },

            fnLiveCheckEndUserNoBulk: function (oEvent) {
                this.fnLiveCheckField(oEvent);
                let oSelectedKey = oEvent?.getSource()?.getSelectedKey();
                if (!oSelectedKey) {
                    let oSelectedRow = oEvent?.getSource()?.getParent(),
                        oCells = oSelectedRow?.getCells();
                    // oCells[7]?.setValue(null); 
                    // oCells[7]?.setValueState("Error"); 
                    // oCells[7]?.setSelectedKey(null); 
                }
            },
            fnLiveCheckEndUserNameBulk: function (oEvent) {
                this.fnLiveCheckFieldName(oEvent);
                // let oSelectedKey = oEvent?.getSource()?.getSelectedKey();
                // if(!oSelectedKey){
                //     let oSelectedRow = oEvent?.getSource()?.getParent(), 
                //         oCells = oSelectedRow?.getCells();

                // }
            },

            fnLiveCheckFieldName: function (oEvent) {
                let oVal = oEvent?.getSource()?.getValue();
                if (oVal) {

                    oEvent?.getSource()?.setValueState("None");
                } else {
                    oEvent?.getSource()?.setValueState("Error");
                }
                this.setMaxLength(oEvent, 40);

            },

            fnLiveCheckField: function (oEvent) {
                let oVal = oEvent?.getSource()?.getValue();
                this.setMaxLength(oEvent, 15);
                if (oVal) {

                    oEvent?.getSource()?.setValueState("None");
                } else {
                    oEvent?.getSource()?.setValueState("Error");
                }
            },

            fnCheckMandateBulkfields: function () {
                let oTable = this.byId("MyMachineTableBulk");
                let oSelectedItems = oTable.getSelectedItems(),
                    isMandat = true;
                oSelectedItems?.forEach(oItem => {
                    let oItemData = oItem.getBindingContext().getObject(),
                        ocells = oItem.getCells(),
                        oNewEndUserID = ocells[6].getValue(),
                        oNewEndUserLocation = ocells[7].getValue();
                    if (!oNewEndUserID) {
                        ocells[6]?.setValueState("Error");
                        isMandat = false;
                    }
                    if (!oNewEndUserLocation) {
                        ocells[7]?.setValueState("Error");
                        isMandat = false;
                    }
                })
                return isMandat;
            },
            fnCheckMandateSinglefields: function () {
                let localJsonModel = this.getOwnerComponent().getModel("localJsonModel"),
                    isTransfer = localJsonModel.getProperty("/isTransfer"),
                    isRequired = true,
                    oNewEndUserID = isTransfer ? this.byId("inputTransferEndUserNo") : this.byId("inputEndUserNo"),
                    oNewEndUserLoc = isTransfer ? this.byId("transferEndUserName") : this.byId("inputEndUserName");

                if (!oNewEndUserID?.getValue()) {
                    oNewEndUserID.setValueState("Error");
                    isRequired = false;
                } else {
                    oNewEndUserID.setValueState("None");
                }

                if (!oNewEndUserLoc?.getValue()) {
                    oNewEndUserLoc.setValueState("Error");
                    isRequired = false;
                } else {
                    oNewEndUserLoc.setValueState("None");
                }

                return isRequired;
            },

            onNextCLick: function (oEvent) {
                let localJsonModel = this.getOwnerComponent().getModel("localJsonModel"),
                    isMove = localJsonModel.getProperty("/isMove"),
                    isTransfer = localJsonModel.getProperty("/isTransfer"),
                    isBulk = localJsonModel.getProperty("/isBulk"),
                    oDatePicker,
                    that = this;
                if (isBulk) {
                    oDatePicker = "idDatePicker"
                    let isDateMand = that.fnCheckMandatDatePicker(oDatePicker);
                    let isFieldMand = that.fnCheckMandateBulkfields();
                    let isBulkMandat = isDateMand && isFieldMand;
                    oDatePicker = "idDatePicker";
                    if (!isBulkMandat) {
                        MessageBox.error(that.oI18n.getText("MandateFields"));
                        return;
                    }
                    that.createPayload();
                } else {
                    let isRequired = that.fnCheckMandateSinglefields();
                    if (isMove && !isTransfer) {
                        oDatePicker = "idDateOfMove";
                    } else if (isTransfer && !isMove) {
                        oDatePicker = "idDateOfTransfer";
                    }
                    if (!that.fnCheckMandatDatePicker(oDatePicker) || !isRequired) {
                        MessageBox.error(that.oI18n.getText("MandateFields"));
                        return;
                    }
                    that.createPayloadSingleSelect();
                }

                MessageBox.confirm(
                    that.oI18n.getText("ConfirmReq"), {
                    actions: [MessageBox.Action.YES, MessageBox.Action.NO],
                    emphasizedAction: MessageBox.Action.YES,
                    onClose: function (oAction) {
                        if (oAction == "YES") {
                            that.fnSubmitMachineData();
                            localJsonModel.setProperty("/switchNextBtnEnable", true);
                            (that.oNodeWizard).setCurrentStep(that.omyMachineWizard);
                            that.fnResetFieldsSingleScenarioMove();
                            that.fnResetFieldsSingleScenarioTransfer();
                        } else {
                            return;
                        }
                    }
                }
                );


            },


            fnSubmitMachineData: function () {
                var that = this;
                this.busy.open()
                let localJsonModel = this.getOwnerComponent().getModel("localJsonModel"),
                    oPayload = localJsonModel.getProperty("/generatedPayload"),
                    oEndPoint = "/MyMachinesSNOW/api/x_ranpa_sn_int/machine_movements/portal_case";
                var Uri = this.getAppModulePath() + oEndPoint;
                $.ajax({
                    url: Uri,
                    method: "POST",
                    contentType: "application/json",
                    data: JSON.stringify(oPayload),
                    success: function (response) {
                        let successMsg = (that.oI18n)?.getText("SubmitMssg") + " " + response?.result?.case_number;
                        MessageBox.success(successMsg)
                        that.busy.close();
                        that.resetMyMachine();
                        that.fnResetFieldsSingleScenarioMove();
                        that.fnResetFieldsSingleScenarioTransfer();
                        that.fnResetTableFieldsBulk();
                        that.byId("idMymachineMovement").close();
                    },
                    error: function (error) {
                        let errorMsg = error?.result?.message;
                        MessageBox.error(errorMsg)
                        that.resetMyMachine();
                        that.fnResetFieldsSingleScenarioMove();
                        that.fnResetFieldsSingleScenarioTransfer();
                        that.fnResetTableFieldsBulk();
                        that.busy.close();
                        that.byId("idMymachineMovement").close();
                    }
                })
            },
            onSubmitVerify: function () {
                var that = this;
                MessageBox.confirm(
                    that.oI18n.getText("SubmitReqConfirmation"), {
                    actions: [MessageBox.Action.YES, MessageBox.Action.NO],
                    emphasizedAction: MessageBox.Action.YES,
                    onClose: function (oAction) {
                        if (oAction == "YES") {
                            that.onSelectVerified();
                        } else {
                            return;
                        }
                    }
                }
                )
            },

            onSelectVerified: async function () {
                let oTable = this?.byId("Vermachinetabledata"),
                    that = this,
                    oSelectedItems = oTable?.getSelectedItems(),
                    oReqInitiatedMsg = (that.oI18n)?.getText("reqInitiated"),
                    oReqCompletedMsg = (that.oI18n)?.getText("reqCompleted");
                MessageBox.information(oReqInitiatedMsg, {
                    actions: ["OK"],
                    emphasizedAction: "OK",
                    onClose: (sAction) => {
                        if (sAction === "OK") {
                            that?.byId("idMymachineVerification")?.close();
                            that.resetMyMachineVerify();
                        } else {

                        }
                    }
                });

                for (const oItem of oSelectedItems) {
                    let oSelectedItemData = oItem?.getBindingContext()?.getObject();
                    await that.fnRowSelectVerification(oSelectedItemData);
                }
                MessageToast.show(oReqCompletedMsg);


            },

            onSelectTableRowData: function (oEvent) {
                let localJsonModel = this.getOwnerComponent().getModel("localJsonModel"),
                    oSelectedDataPath = oEvent.getSource().getSelectedContextPaths(),
                    oMachineTable = this.byId("mymachinetabledata"),
                    isTransfer = localJsonModel.getProperty("/isTransfer"),
                    isMove = localJsonModel.getProperty("/isMove");
                if (isMove) {
                    this.fnSetNewEndUserDropdown("inputEndUserNo", null, null);
                    this.fnSetNewEndUserNameDropdown("inputEndUserName", null, null);
                } else if (isTransfer) {
                    this.fnSetNewEndUserNameDropdown("transferEndUserName", null, null);
                    this.fnSetNewEndUserDropdown("inputTransferEndUserNo", null, null);
                }

                this.fnResetFieldsSingleScenarioMove();
                this.fnResetFieldsSingleScenarioTransfer();
                if (oMachineTable) {
                    let oSelectedRowData = oMachineTable?.getSelectedItem()?.getBindingContext()?.getObject();
                    localJsonModel.setProperty("/selectedRowFormData", oSelectedRowData);
                }

                if (oSelectedDataPath?.length) {
                    localJsonModel.setProperty("/switchNextBtnEnable", true);
                    localJsonModel.setProperty("/isClickedRow", true);

                } else {
                    localJsonModel.setProperty("/switchNextBtnEnable", false);
                }
                (this.oNodeWizard).setCurrentStep(this.oFillingForm);
                localJsonModel.setProperty("/isStepSubmitEnabled", true);

            },

            fnResetTableFieldsBulk: function () {
                let oTable = this?.byId("MyMachineTableBulk"),
                    oIdDatePicker = this?.byId("idDatePicker"),
                    oIdCommentBulk = this?.byId("idCommentBulk"),
                    oSelectedItems = oTable?.getSelectedItems();
                oIdCommentBulk?.setValue(null);
                oIdDatePicker?.setValue(null);
                oIdDatePicker?.setValueState("None");
                oSelectedItems?.forEach((oItem) => {
                    let itemData = oItem?.getBindingContext()?.getObject(),
                        cells = oItem?.getCells();
                    cells[6]?.setValue(null);
                    cells[7]?.setValue(null);

                    cells[6]?.setValueState("None");
                    cells[7]?.setValueState("None");

                });
            },

            onMultiSelectTableRowData: function (oEvent) {
                let localJsonModel = this.getOwnerComponent().getModel("localJsonModel"),
                    oSelectedDataPath = oEvent.getSource().getSelectedContextPaths();
                oEvent?.getParameter("listItem")?.getCells()[6]?.setSelectedKey(null);
                oEvent?.getParameter("listItem")?.getCells()[7]?.setSelectedKey(null);

                if (oSelectedDataPath?.length) {
                    localJsonModel.setProperty("/isClickedRow", true);
                    this.fnSetNewEndUserDropdown(null, oEvent?.getParameter("listItem")?.getCells()[7], true);
                    this.fnSetNewEndUserNameDropdown(null, oEvent?.getParameter("listItem")?.getCells()[6], true);

                } else {
                    oEvent?.getParameter("listItem")?.getCells()[7]?.setSelectedKey(null);
                    oEvent?.getParameter("listItem")?.getCells()[7]?.setValue(null);
                    oEvent?.getParameter("listItem")?.getCells()[6]?.setValue(null);
                    oEvent?.getParameter("listItem")?.getCells()[8]?.setValue(null);
                    oEvent?.getParameter("listItem")?.getCells()[9]?.setValue(null);
                    oEvent?.getParameter("listItem")?.getCells()[10]?.setValue(null);
                    oEvent?.getParameter("listItem")?.getCells()[11]?.setValue(null);
                    oEvent?.getParameter("listItem")?.getCells()[12]?.setValue(null);
                }
                localJsonModel.setProperty("/isStepSubmitEnabled", true);
                this.fnSetMachineTableBulkEditability(oEvent);
                this.onAfterRendering(oEvent);
            },

            setMaxLength: function (oEvent, length) {
                const oInput = oEvent?.getSource();

                const oValue = oInput?.getValue();

                if (oValue?.length > length) {
                    const oTruncatedValue = oValue?.substring(0, length);
                    oInput?.setValue(oTruncatedValue);
                    sap.m.MessageToast.show(`Maximum length of ${length} characters exceeded!`);
                }
            },

            createPayload: function () {
                var oLoginUserModel = this.getOwnerComponent().getModel("oLoggedInUsrMdl");
                var oRequestorEmail = oLoginUserModel?.getProperty("/email");
                let oTable = this.byId("MyMachineTableBulk");
                let oSelectedItems = oTable.getSelectedItems();
                let localJsonModel = this.getOwnerComponent().getModel("localJsonModel");
                let isTransfer = localJsonModel.getProperty("/isTransfer");
                let oRequestType = isTransfer ? "Transfer" : "Move";
                let oSingleOrBulk = oSelectedItems.length > 1 ? "BULK" : "SINGLE";
                const formatDate = (date) => {
                    let oDate = new Date(date),
                        oDay = String(oDate.getDate()).padStart(2, '0'),
                        oMonth = String(oDate.getMonth() + 1).padStart(2, '0'),
                        oYear = oDate.getFullYear();
                    return `${oYear}-${oMonth}-${oDay}`;
                };
                let oDateOfMove = formatDate(localJsonModel.getProperty("/bulkDateOfMove")),
                    oComments = localJsonModel.getProperty("/bulkGlobalComment"),
                    oCustomerId = (oSelectedItems[0]?.getCells())[0]?.getText(),
                    oCustomerName = (oSelectedItems[0]?.getCells())[0]?.getTitle(),
                    oSelectedItemData = [];

                oSelectedItems.forEach((oItem) => {
                    let oItemData = oItem.getBindingContext().getObject(),
                        oCells = oItem.getCells(),
                        oNewEndUserID = oCells[7].getValue(),
                        oNewEndUserLocation = oCells[6].getValue(),
                        oNewDistributorNumber = oCells[8].getValue(),
                        oNewDistributorName = oCells[9].getValue(),
                        oNewDistributorAddress = oCells[10].getValue(),
                        oNewDistributorState = oCells[11].getValue(),
                        oNewDistributorCountry = oCells[12].getValue();
                    oSelectedItemData.push({
                        "serialNumber": oItemData.SerialNumber || "",
                        "legacySerialNumber": oItemData.LegacySerialNumber || "",
                        "newDistributorNumber": isTransfer ? oNewDistributorNumber : "",
                        "newDistributorName": isTransfer ? oNewDistributorName : "",
                        "newDistributorAddress": isTransfer ? oNewDistributorAddress : "",
                        "newDistributorState": isTransfer ? oNewDistributorState : "",
                        "newDistributorCountry": isTransfer ? oNewDistributorCountry : "",
                        "endUserID": oItemData.LocationID || "",
                        "endUserLocation": oItemData.LocationDescription || "",
                        "newEndUserID": oNewEndUserID,
                        "newEndUserLocation": oNewEndUserLocation,
                    });
                });
                let payload = {
                    requestType: oRequestType || "",
                    dateOfMove: oDateOfMove || "",
                    comments: oComments || "",
                    customerID: oCustomerId || "",
                    customerName: oCustomerName || "",
                    requestedBy: oRequestorEmail,
                    selectedItems: oSelectedItemData,
                };
                localJsonModel.setProperty("/generatedPayload", payload);

            },

            createPayloadSingleSelect: function () {
                var oLoginUserModel = this.getOwnerComponent().getModel("oLoggedInUsrMdl");
                var oRequestorEmail = oLoginUserModel?.getProperty("/email");
                let oTable = this.byId("mymachinetabledata");
                let oSelectedItem = oTable.getSelectedItem();
                let localJsonModel = this.getOwnerComponent().getModel("localJsonModel");
                let isTransfer = localJsonModel.getProperty("/isTransfer");
                let oRequestType = isTransfer ? "Transfer" : "Move";
                let oSingleOrBulk = "SINGLE";
                const formatDate = (date) => {
                    let oDate = new Date(date),
                        oDay = String(oDate.getDate()).padStart(2, '0'),
                        oMonth = String(oDate.getMonth() + 1).padStart(2, '0'),
                        oYear = oDate.getFullYear();
                    return `${oYear}-${oMonth}-${oDay}`;
                };
                let oItemData = oSelectedItem.getBindingContext().getObject();
                let oSelectedItemData = [],
                    oDateOfMove = isTransfer ? formatDate(this?.byId("idDateOfTransfer")?.getValue()) : formatDate(this?.byId("idDateOfMove")?.getValue()),
                    oComments = isTransfer ? this.byId("commentsInput")?.getValue() : this?.byId("comments")?.getValue(),
                    oNewEndUserID = isTransfer ? this.byId("inputTransferEndUserNo")?.getValue() : this.byId("inputEndUserNo")?.getValue(),
                    oNewEndUserLoc = isTransfer ? this.byId("transferEndUserName")?.getValue() : this.byId("inputEndUserName")?.getValue(),
                    oNewDistributorNumber = isTransfer ? this.byId("distributorNo")?.getValue() : "",
                    oNewDistributorName = isTransfer ? this.byId("distributorName")?.getValue() : "",
                    oNewDistributorAddress = isTransfer ? this.byId("distributorAddress")?.getValue() : "",
                    oNewDistributorState = isTransfer ? this.byId("distributorState")?.getValue() : "",
                    oNewDistributorCountry = isTransfer ? this.byId("distributorCountry")?.getValue() : "";
                let obj = {
                    "serialNumber": oItemData?.SerialNumber || "",
                    "legacySerialNumber": oItemData?.LegacySerialNumber || "",
                    "newDistributorNumber": oNewDistributorNumber || "",
                    "newDistributorName": oNewDistributorName || "",
                    "newDistributorAddress": oNewDistributorAddress || "",
                    "newDistributorState": oNewDistributorState || "",
                    "newDistributorCountry": oNewDistributorCountry || "",
                    "endUserID": oItemData?.LocationID || "",
                    "endUserLocation": oItemData?.LocationDescription || "",
                    "newEndUserID": oNewEndUserID || "",
                    "newEndUserLocation": oNewEndUserLoc || "",
                }
                oSelectedItemData.push(obj)
                let payload = {
                    requestType: oRequestType,
                    dateOfMove: oDateOfMove || "",
                    comments: oComments || "",
                    customerID: oItemData.CustomerID,
                    customerName: oItemData.CustomerDescription,
                    requestedBy: oRequestorEmail,
                    selectedItems: oSelectedItemData
                };
                localJsonModel.setProperty("/generatedPayload", payload);

            },
            fnFormatDate: function (date) {
                let oDate = new Date(date),
                    oDay = String(oDate.getDate()).padStart(2, '0'),
                    oMonth = String(oDate.getMonth() + 1).padStart(2, '0'),
                    oYear = oDate.getFullYear();
                return `${oYear}-${oMonth}-${oDay}`;
            },

            fnRowSelectVerification: function (oSelectedRowData) {
                return new Promise(resolve => {
                    var that = this;
                    let oPayload = {
                        serial_number: oSelectedRowData?.SerialNumber,
                        last_verification_date: that.fnFormatDate(new Date()),
                        tag_id: ""
                    },
                        Uri = this.getAppModulePath() + "/MyMachinesCPI/machineverification";
                    $.ajax({
                        url: Uri,
                        method: "POST",
                        contentType: "application/json",
                        data: JSON.stringify(oPayload),
                        success: function (response) {
                            let oSuccessMsg = (that.oI18n)?.getText("submitMsgVerify");
                            MessageToast.show(oSuccessMsg)
                            resolve(true)
                        },
                        error: function (error) {
                            let oErrorMsg = (that.oI18n)?.getText("errorMsgVerify")
                            MessageBox.error(oErrorMsg);
                            resolve(true)
                        }
                    })
                })
            },


            resetBulkMachineTable: function () {
                var oTable = this.byId("MyMachineTableBulk");
                let localJsonModel = this.getOwnerComponent().getModel("localJsonModel");
                var isTransfer = localJsonModel.getProperty("/isTransfer");
                if (oTable) {
                    var oRows = oTable?.getItems();

                    oRows?.forEach(function (oItem) {
                        oItem?.setSelected(false);
                        const oInput3 = oItem.getCells()[6];
                        const oInput4 = oItem.getCells()[7];
                        oInput3.setEditable(false);
                        oInput4.setEditable(false);
                        if (isTransfer) {
                            const oInput5 = oItem.getCells()[8];
                            const oInput6 = oItem.getCells()[9];
                            const oInput7 = oItem.getCells()[10];
                            const oInput8 = oItem.getCells()[11];
                            const oInput9 = oItem.getCells()[12];
                            oInput5.setEditable(false);
                            oInput6.setEditable(false);
                            oInput7.setEditable(false);
                            oInput8.setEditable(false);
                            oInput9.setEditable(false);

                        }
                    });

                    oTable?.invalidate();
                }
            },
            fnSetMachineTableBulkEditability: function (oEvent) {
                const oTable = oEvent.getSource();
                const oSelectedItems = oTable.getSelectedItems();
                let localJsonModel = this.getOwnerComponent().getModel("localJsonModel"),
                    isTransfer = localJsonModel.getProperty("/isTransfer");

                oTable.getItems().forEach((oItem) => {
                    const oInput3 = oItem.getCells()[6];
                    const oInput4 = oItem.getCells()[7];
                    oInput3.setEditable(false);
                    oInput4.setEditable(false);
                    if (isTransfer) {
                        const oInput5 = oItem.getCells()[8];
                        const oInput6 = oItem.getCells()[9];
                        const oInput7 = oItem.getCells()[10];
                        const oInput8 = oItem.getCells()[11];
                        const oInput9 = oItem.getCells()[12];
                        oInput5.setEditable(false);
                        oInput6.setEditable(false);
                        oInput7.setEditable(false);
                        oInput8.setEditable(false);
                        oInput9.setEditable(false);

                    }
                });

                oSelectedItems.forEach((oItem) => {
                    const oInput1 = oItem.getCells()[0];
                    const oInput3 = oItem.getCells()[6];
                    const oInput4 = oItem.getCells()[7];
                    oInput3.setEditable(true);
                    oInput4.setEditable(true);
                    if (isTransfer) {
                        const oInput5 = oItem.getCells()[8];
                        const oInput6 = oItem.getCells()[9];
                        const oInput7 = oItem.getCells()[10];
                        const oInput8 = oItem.getCells()[11];
                        const oInput9 = oItem.getCells()[12];
                        oInput5.setEditable(true);
                        oInput6.setEditable(true);
                        oInput7.setEditable(true);
                        oInput8.setEditable(true);
                        oInput9.setEditable(true);
                    }
                });
            },
            onSelectEndUserName: function (oEvent) {
                var oSelectedItemText = oEvent?.getParameter("selectedItem")?.getAdditionalText();
                if (oSelectedItemText) {
                    this.byId("inputEndUserNo")?.setSelectedKey(oSelectedItemText);
                    this.byId("inputEndUserNo")?.setValue(oSelectedItemText);
                    this.byId("inputEndUserNo")?.setValueState("None");
                    this.byId("inputEndUserName")?.setValueState("None");
                } else {
                    this.byId("inputEndUserNo")?.setValueState("Error");
                    this.byId("inputEndUserName")?.setValueState("Error");
                    this.byId("inputEndUserNo")?.setSelectedKey(null);
                    this.byId("inputEndUserNo")?.setValue(null);
                }

            },
            onSelectEndUserTransferName: function (oEvent) {
                var oSelectedItemText = oEvent?.getSource()?.getSelectedKey();
                if (oSelectedItemText) {
                    this.byId("inputTransferEndUserNo")?.setSelectedKey(oSelectedItemText);
                    this.byId("inputTransferEndUserNo")?.setValue(oSelectedItemText);
                    this.byId("inputTransferEndUserNo")?.setValueState("None");
                    this.byId("transferEndUserName")?.setValueState("None");
                } else {
                    this.byId("inputTransferEndUserNo")?.setValueState("Error");
                    this.byId("transferEndUserName")?.setValueState("Error");
                    this.byId("inputTransferEndUserNo")?.setSelectedKey(null);
                    this.byId("inputTransferEndUserNo")?.setValue(null);
                }

            },
            onSelectTransferEndUserName: function (oEvent) {
                var oSelectedItem2 = oEvent?.getParameter("selectedItem")?.getAdditionalText();
                if (oSelectedItem2) {
                    this.byId("inputTransferEndUserNo").setSelectedKey(oSelectedItem2);
                    this.byId("inputTransferEndUserNo").setValue(oSelectedItem2);
                    this.byId("inputTransferEndUserNo").setValueState("None");
                } else {
                    this.byId("inputTransferEndUserNo")?.setSelectedKey(null);
                    this.byId("inputTransferEndUserNo")?.setValue(null);
                }
            },
            nextStepNavigation: function (selectedDataPath) {
            },
            multiSelection: function (selectedDataPath) {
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
                            oWrkbkCols[i].label = "Customer Name";
                            oWrkbkCols[i].property = "CustomerDescription";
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
                        case (this.oI18n).getText("columnEndUser"):
                            oWrkbkCols[i].label = "End User Name";
                            oWrkbkCols[i].property = "LocationDescription";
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
                const customerIndex = oWrkbkCols.findIndex(c => c.label === "Machine Description");
                if (customerIndex !== -1) {
                    oWrkbkCols.splice(customerIndex, 0,
                        {
                            label: "Customer Number",
                            property: "CustomerID",
                            type: sap.ui.export.EdmType.String
                        }
                    );
                }
                const endUserIndex = oWrkbkCols.findIndex(c => c.label === "Street "); 
                if (endUserIndex !== -1) {
                    oWrkbkCols.splice(endUserIndex, 0,
                        {
                            label: "End User Number",
                            property: "LocationID", 
                            type: sap.ui.export.EdmType.String
                        }
                    );
                }
            },

            fnSetNewEndUserDropdown: function (newEndUserInputId, isBulkEndUserInput, isBulk) {
                let oSelectedCustomers = this.getOwnerComponent().getModel("localJsonModel").getProperty("/aSelectedCustomers");
                let oLocationComboBox = this.byId(newEndUserInputId);
                let oModel = this.getView().getModel();
                this.getOwnerComponent().getModel("localJsonModel").setProperty("/aSelectedCustomers", oSelectedCustomers);

                if (isBulk) {
                    oLocationComboBox = isBulkEndUserInput;
                }
                if (oSelectedCustomers?.length) {
                    let oFilters = [];
                    oSelectedCustomers?.map(item => {
                        let oFilter = new Filter("CustomerID", FilterOperator.EQ, item);
                        oFilters.push(oFilter);
                    })
                    oLocationComboBox.bindItems({
                        path: "/ZC_MyMachinesLocations",
                        template: new sap.ui.core.ListItem({
                            key: "{ID}",
                            text: "{ID}",
                            additionalText: "{Description}",
                        }),
                        filters: oFilters,
                    });
                } else {
                    oLocationComboBox.unbindItems();
                    oLocationComboBox.bindItems({
                        path: "/ZC_MyMachinesLocations",
                        template: new sap.ui.core.ListItem({
                            key: "{ID}",
                            text: "{ID}",
                            additionalText: "{Description}",
                        }),
                    });
                }
            },
            fnSetNewEndUserNameDropdown: function (newEndUserInputName, isBulkEndUserInput, isBulk) {
                let oSelectedCustomers = this.getOwnerComponent().getModel("localJsonModel").getProperty("/aSelectedCustomers");
                let oLocationComboBox = this.byId(newEndUserInputName);
                let oModel = this.getView().getModel();
                this.getOwnerComponent().getModel("localJsonModel").setProperty("/aSelectedCustomers", oSelectedCustomers);

                if (isBulk) {
                    oLocationComboBox = isBulkEndUserInput;
                }
                if (oSelectedCustomers?.length) {
                    let oFilters = [];
                    oSelectedCustomers?.map(item => {
                        let oFilter = new Filter("CustomerID", FilterOperator.EQ, item);
                        oFilters.push(oFilter);
                    })
                    this.fetchLocations(oFilters);
                } else {
                    this.fetchLocations([]);
                }
            },

            onCustomerChange: function (oEvent) {
                const oSelectedCustomers = oEvent.getSource().getSelectedKeys();
                const oLocationComboBox = this.byId("inputLocations");
                const oModel = this.getView().getModel();
                this.getOwnerComponent().getModel("localJsonModel").setProperty("/aSelectedCustomers", oSelectedCustomers);

                if (oSelectedCustomers.length) {
                    let oFilters = [];
                    oSelectedCustomers.map(item => {
                        let oFilter = new Filter("CustomerID", FilterOperator.EQ, item);
                        oFilters.push(oFilter);
                    })    
                    this.fetchLocations(oFilters);
                } else {
                    this.fetchLocations([]);
                    
                }
            }
        });
    });
