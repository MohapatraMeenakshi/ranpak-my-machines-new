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

            _handleRouteMatched: function (oEvent) {
                this.oBlkUpldMdl = this.getOwnerComponent().getModel("oBlkUpldMdl");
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
                var localJsonModel = this.getOwnerComponent().getModel("localJsonModel");
                var oFiltrBar = this.getView().byId("idMyMachinesFB");
                var oBindingParam = oEvent.getParameter("bindingParams");
                var oSlctQuery = oBindingParam.parameters.select
                oSlctQuery += ",CustomerDescription,LocationDescription";
                oBindingParam.parameters.select = oSlctQuery;

                var oSelctdFiltrs = oFiltrBar.getAllFiltersWithValues();
                for (var i = 0; i < oSelctdFiltrs.length; i++) {
                    this.formFiltersForTable(oBindingParam, oFiltrBar, oSelctdFiltrs[i]);
                }
                localJsonModel.setProperty("/filterArr",oBindingParam.filters);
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

                    const aCombinedFilter = new Filter([oFilter1, oFilter2, oFilter3], false);
                    oBindingParam.filters.push(aCombinedFilter);

                    this.byId("inputNewSerialNumber").setTokens([new Token({ key: sHash, text: sHash })]);
                }
                //HASH Check End
            },
            onFilteredReqMovement: function (oTable) {
                var localJsonModel = this.getOwnerComponent().getModel("localJsonModel");
                var FilterTabMyMachine = localJsonModel.getProperty("/filterArr");
                var oBinding = oTable.getBinding("items");
                let aFilters = FilterTabMyMachine?.map(group => {
                    return new sap.ui.model.Filter({
                        filters: group.aFilters.map(filter => {
                            return new sap.ui.model.Filter(filter.sPath, filter.sOperator, filter.oValue1);
                        }),
                        and: group._bMultiFilter 
                    });
                });
                if (oBinding) {
                    oBinding.filter(aFilters);
                }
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
            generateTblTmplt: function (columnName) {
                var that = this;
                var oUICntrl = "";
                var oCurrDt = new Date();
                var oPriorDate = new Date(new Date().setDate(oCurrDt.getDate() - 60));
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
                var oUploadedFiles = oEvent.getSource().oFileUpload.files;
                var oAttachmentMdl = this.getOwnerComponent().getModel("oAttachmentMdl");
                var oAttachmentsMdlDt = oAttachmentMdl.getProperty("/results");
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
                var oView = this.getView();
                var that = this;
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

                        var oMyRebatesPg = oView.byId("idMyRebatesPg");
                        var oMyRebatesTbl = oView.byId("idMyRebatesTbl");
                        let oTable = that.byId("mymachinetabledata");
                        that.onFilteredReqMovement(oTable);
                    });
                } else {
                    this.byId("idMymachineMovement").open();
                    let oTable = that.byId("mymachinetabledata");
                    that.onFilteredReqMovement(oTable);
                    this.resetBlkClmWiz();
                }
               


            },
            onOpeningMV:function(){
                var oView=this.getView();
                var that=this;
                if(!this.byId("idMymachineVerification")){
                    Fragment.load({
                        id:oView.getId(),
                        name:"ranpak.wz.machinelist.fragment.machineVerification",
                        controller:this
                    }).then(function(oDialog){
                        oView.addDependent(oDialog);
                        oDialog.open();
                        let oTable = that.byId("Vermachinetabledata");
                        that.onFilteredReqMovement(oTable);
                    });
                }else{
                    this.byId("idMymachineVerification").open();
                    let oTable=that.byId("Vermachinetabledata");
                    that.onFilteredReqMovement(oTable); 
                    this.resetBlkClmWizVerify();                
                }
            },

            onVerifyTableRowData: async function(oEvent){
                let localJsonModel=this.getOwnerComponent().getModel("localJsonModel"),
                selectedDataVerify=oEvent.getSource().getSelectedContextPaths(),
                machineTable=this.byId("Vermachinetabledata"),
                oBlkSubmitBtn = this.getView().byId("idSelectNxt"),
                aSelectedItems = machineTable?.getSelectedItems();
                if(aSelectedItems?.length){
                    oBlkSubmitBtn?.setEnabled(true);
                }else{
                    oBlkSubmitBtn?.setEnabled(false);
                }
                if(machineTable){
                    let aSelectedRowData=machineTable?.getSelectedItem()?.getBindingContext()?.getObject();
                    localJsonModel.setProperty("/selectedRow",aSelectedRowData);
                }
                if (selectedDataVerify?.length) {
                    localJsonModel.setProperty("/switchNextBtnEnable", true);
                    localJsonModel.setProperty("/isClickedRow", true);

                } else {
                    localJsonModel.setProperty("/switchNextBtnEnable", false);
                }
                localJsonModel.setProperty("/isStepSubmitEnabled", true);
            },
            onSingleBulkSwitchChange: function (oEvent) {
                var oI18n = this.getOwnerComponent().getModel("i18n").getResourceBundle();
                var bState = oEvent.getParameter("state"); 
                var oWizard = this.byId("idNodeWizard");
                var aWizardSteps = oWizard.getSteps();
                var localJsonModel = this.getOwnerComponent().getModel("localJsonModel");
                var isMove = localJsonModel.getProperty("/isMove");
                var isTransfer = localJsonModel.getProperty("/isTransfer")
                var isClickedRow = localJsonModel.getProperty("/isClickedRow");
                var isDwnldTemp = localJsonModel.getProperty("/isDwnldTemp");
                var that = this;
                let oTable;
                this.fnResetFieldsSingleScenarioMove();
                this.fnResetFieldsSingleScenarioTransfer();
                this.fnResetTableFieldsBulk();

                if(bState){
                    oTable = that.byId("MyMachineTableBulk");

                }else{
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
                var localJsonModel = this.getOwnerComponent().getModel("localJsonModel");
                var oUploadedFile = oEvent.getSource().oFileUpload.files[0];
                this.resetAttachMdl();
                var oBlkSubmitBtn = this.getView().byId("idBlkNextBtn");
                oBlkSubmitBtn.setEnabled(false);
                this.oParseExcel(oUploadedFile);
                localJsonModel.setProperty("/switchNextBtnEnable", true);
            },

            oParseExcel: function (oUploadedFile) {
                var that = this;
                var oExcelDt = {},
                    oWS = "";
                var localJsonModel = this.getOwnerComponent().getModel("localJsonModel");
                if (oUploadedFile && window.FileReader) {
                    var reader = new FileReader();
                    reader.onload = function (e) {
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
                    reader.readAsBinaryString(oUploadedFile);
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
                var that = this;
                var oBlkUpldTbl = this.getView().byId("idBlkUpldTbl");
                oBlkUpldTbl.bindColumns("oBlkUpldMdl>/columns", function (sId, oContext) {
                    var columnName = oContext.getObject();
                    if (columnName && columnName.indexOf("/") !== -1) {
                        columnName = columnName.split("/")[0];
                    }
                    var oTmplt = that.generateTblTmplt(columnName);
                    return new Column({
                        label: columnName,
                        template: oTmplt,
                        width: "12rem",
                        tooltip: columnName,
                        sortProperty: columnName,
                        filterProperty: columnName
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
            onCancelVerify: function(){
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

            resetMyMachineVerify: function(){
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
                let switchState = oEvent.getSource().getState();
                var localJsonModel = this.getOwnerComponent().getModel("localJsonModel")
                var secondSwitch = this.byId("machineTransferSwitch").getState();
                var bulkSwitch = this.byId("singleBulkSwitch").getState();
                var isClickedRow = localJsonModel.getProperty("/isClickedRow"),
                that=this;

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

                                if (switchState) {
                                    localJsonModel.setProperty("/isMove", true);
                                    localJsonModel.setProperty("/isMoveSwitch", true);
                                    localJsonModel.setProperty("/isTransfer", false);
                                    this.byId("machineTransferSwitch").setState(false);
                                    this.oNodeWizard.setCurrentStep(this.omyMachineWizard);
                                } else {
                                    localJsonModel.setProperty("/isMove", false);
                                }

                                if (!switchState && !secondSwitch) {
                                    this.oNodeWizard.setCurrentStep(this.oMoveTWizard);
                                }

                                localJsonModel.setProperty("/isStepSubmitEnabled", false);

                                if (bulkSwitch) {
                                    this.resetBulkMachineTable();
                                } else {
                                    this.resetMachineTable();
                                }
                            } else {
                                if (switchState) {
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

                    if (switchState) {
                        localJsonModel.setProperty("/isMove", true);
                        localJsonModel.setProperty("/isMoveSwitch", true);
                        localJsonModel.setProperty("/isTransfer", false);
                        this.byId("machineTransferSwitch").setState(false);
                        this.oNodeWizard.setCurrentStep(this.omyMachineWizard);
                    } else {
                        localJsonModel.setProperty("/isMove", false);
                    }

                    if (!switchState && !secondSwitch) {
                        this.oNodeWizard.setCurrentStep(this.oMoveTWizard);
                    }

                    localJsonModel.setProperty("/isStepSubmitEnabled", false);

                    if (bulkSwitch) {
                        this.resetBulkMachineTable();
                    } else {
                        this.resetMachineTable();
                    }
                }
            },
            onSwitchTransfer: function (oEvent) {
                let switchTransfer = oEvent.getSource().getState();
                var firstSwitch = this.byId("machineMoveSwitch").getState();
                var localJsonModel = this.getOwnerComponent().getModel("localJsonModel")
                var bulkSwitch = this.byId("singleBulkSwitch").getState();
                const oTable = this.byId("MyMachineTableBulk");
                var isClickedRow = localJsonModel.getProperty("/isClickedRow"),
                that=this;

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
                                if (switchTransfer) {

                                    this.byId("machineMoveSwitch").setState(false);
                                    (this.oNodeWizard).setCurrentStep(this.omyMachineWizard);
                                    localJsonModel.setProperty("/isTransfer", true);
                                    localJsonModel.setProperty("/isMove", false);
                                } else {
                                    localJsonModel.setProperty("/isTransfer", false);
                                }
                                if (switchTransfer == false && firstSwitch == false) {
                                    (this.oNodeWizard).setCurrentStep(this.oMoveTWizard);

                                }
                                localJsonModel.setProperty("/isStepSubmitEnabled", false);
                                if (bulkSwitch) {
                                    this.resetBulkMachineTable();
                                } else {
                                    this.resetMachineTable();
                                }
                            }
                            else {
                                if (switchTransfer) {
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
                    if (switchTransfer) {

                        this.byId("machineMoveSwitch").setState(false);
                        (this.oNodeWizard).setCurrentStep(this.omyMachineWizard);
                        localJsonModel.setProperty("/isTransfer", true);
                        localJsonModel.setProperty("/isMove", false);
                    } else {
                        localJsonModel.setProperty("/isTransfer", false);
                    }
                    if (switchTransfer == false && firstSwitch == false) {
                        (this.oNodeWizard).setCurrentStep(this.oMoveTWizard);

                    }
                    localJsonModel.setProperty("/isStepSubmitEnabled", false);
                    if (bulkSwitch) {
                        this.resetBulkMachineTable();
                    } else {
                        this.resetMachineTable();
                    }
                }

            },

            onSelectBulkEndUserNo: function(oEvent){
                let val = oEvent?.getSource()?.getValue(),
                localJsonModel = this.getOwnerComponent().getModel("localJsonModel"),

                endUserName= oEvent?.getParameter("selectedItem")?.getAdditionalText();

                if(val && endUserName){
                    let selectedRow = oEvent.getSource().getParent(); 
                    let cells = selectedRow.getCells();

                    cells[6]?.setSelectedKey(val); 
                    cells[7]?.setValue(endUserName); 
                    cells[6]?.setValueState("None");
                    cells[7]?.setValueState("None");
                    let rowContext = selectedRow.getBindingContext();
                    if (rowContext) {
                        localJsonModel.setProperty(rowContext.getPath() + "/key", val); 
                        localJsonModel.setProperty(rowContext.getPath() + "/additionalText", endUserName); 
                    }
                }
            },
            onSelectBulkEndUserName: function(oEvent){
                let val = oEvent?.getSource()?.getValue(),
                localJsonModel = this.getOwnerComponent().getModel("localJsonModel"),

                endUserNo= oEvent?.getSource()?.getSelectedKey();

                if(val && endUserNo){
                    let selectedRow = oEvent.getSource().getParent(); 
                    let cells = selectedRow.getCells();

                    cells[6]?.setSelectedKey(endUserNo); 
                    cells[7]?.setValue(val); 
                    cells[6]?.setValueState("None");
                    cells[7]?.setValueState("None");
                    let rowContext = selectedRow.getBindingContext();
                    if (rowContext) {
                        localJsonModel.setProperty(rowContext.getPath() + "/key", endUserNo); 
                        localJsonModel.setProperty(rowContext.getPath() + "/additionalText", val); 
                    }
                }
            },

            fnResetFieldsSingleScenarioMove: function(){
                let that = this,
                    fieldsMappingId = [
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
                fieldsMappingId?.map(item =>{
                    if(item?.fieldId == "inputEndUserNo"){
                        this?.byId(item?.fieldId)?.setSelectedKey(null);
                    }
                    if(item?.fieldId == "inputEndUserName"){
                        this?.byId(item?.fieldId)?.setSelectedKey(null);
                    }
                    this?.byId(item?.fieldId)?.setValue(null);
                    this?.byId(item?.fieldId)?.setValueState("None");
                });
            },

            fnResetFieldsSingleScenarioTransfer: function(){
                let that = this,
                    fieldsMappingId = [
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
                fieldsMappingId?.map(item =>{
                    if(item?.fieldId == "inputTransferEndUserNo"){
                        this?.byId(item?.fieldId)?.setSelectedKey(null);
                    }
                    if(item?.fieldId == "transferEndUserName"){
                        this?.byId(item?.fieldId)?.setSelectedKey(null);
                    }
                    this?.byId(item?.fieldId)?.setValue(null);
                    this?.byId(item?.fieldId)?.setValueState("None");
                })
            },

            fnCheckCorrectDate: function(sVal) {
                const date = new Date(sVal);
                return date instanceof Date && !isNaN(date);
            },

            fnChangeDatePicker: function(oEvent){
                let sVal = oEvent?.getSource()?.getValue();
                let oDatePicker = this.byId("idDatePicker"),
                that=this;
                if(sVal && this.fnCheckCorrectDate(sVal)){
                    oEvent?.getSource()?.setValueState("None");
                    oEvent?.getSource()?.setValueStateText("");
                }else{
                    oDatePicker.setValueState("Error");
                    oDatePicker.setValue(null);
                    oDatePicker.setValueStateText(that.oI18n.getText("DateFormat"));
                    sap.m.MessageToast.show(that.oI18n.getText("DateMandate"));
                }
            },

            fnCheckMandatDatePicker: function(datePickerId){
                let oDatePicker = this.byId(datePickerId),
                that=this;

                    let sDateValue = oDatePicker.getDateValue();
                    if (!sDateValue) {
                        oDatePicker.setValueState("Error");
                        oDatePicker.setValueStateText(that.oI18n.getText("DateReq"));
                        return false;
                    }
                return true;
            },

            fnLiveCheckEndUserNoSingleTransfer: function(oEvent){
                this.fnLiveCheckField(oEvent);
                let selectedKey = oEvent?.getSource()?.getSelectedKey();
                if(!selectedKey){
                    this.byId("transferEndUserName")?.setValue(null);
                    this.byId("transferEndUserName")?.setSelectedKey(null);
                    this.byId("transferEndUserName")?.setValueState("Error"); 
                }
            },

            fnLiveCheckEndUserNoSingleMove: function(oEvent){
                this.fnLiveCheckField(oEvent);
                let selectedKey = oEvent?.getSource()?.getSelectedKey();
                if(!selectedKey){
                    this.byId("inputEndUserName")?.setValue(null);
                    this.byId("inputEndUserName")?.setSelectedKey(null);
                    this.byId("inputEndUserName")?.setValueState("Error"); 
                }
            },

            fnLiveCheckEndUserNoBulk: function(oEvent){
                this.fnLiveCheckField(oEvent);
                let selectedKey = oEvent?.getSource()?.getSelectedKey();
                if(!selectedKey){
                    let selectedRow = oEvent?.getSource()?.getParent(),
                        cells = selectedRow?.getCells();
                    cells[7]?.setValue(null); 
                    cells[7]?.setValueState("Error"); 
                    cells[7]?.setSelectedKey(null); 
                }
            },
            fnLiveCheckEndUserNameBulk: function(oEvent){
                this.fnLiveCheckFieldName(oEvent);
                let selectedKey = oEvent?.getSource()?.getSelectedKey();
                if(!selectedKey){
                    let selectedRow = oEvent?.getSource()?.getParent(), 
                        cells = selectedRow?.getCells();

                }
            },

            fnLiveCheckFieldName: function(oEvent){
                let val = oEvent?.getSource()?.getValue();
                if(val){

                    oEvent?.getSource()?.setValueState("None");
                }else{
                    oEvent?.getSource()?.setValueState("Error");
                }
                this.setMaxLength(oEvent, 40);

            },

            fnLiveCheckField: function(oEvent){
                let val = oEvent?.getSource()?.getValue();
                this.setMaxLength(oEvent, 15);
                if(val){

                    oEvent?.getSource()?.setValueState("None");
                }else{
                    oEvent?.getSource()?.setValueState("Error");
                }
            },

            fnCheckMandateBulkfields: function(){
                let oTable = this.byId("MyMachineTableBulk"); 
                let oSelectedItems = oTable.getSelectedItems(),
                    isMandat = true;
                oSelectedItems?.forEach(oItem=>{
                    let itemData = oItem.getBindingContext().getObject(); 
                    let cells = oItem.getCells();
                    let newEndUserID =cells[6].getValue();
                    let newEndUserLocation=cells[7].getValue();
                    if(!newEndUserID){
                        cells[6]?.setValueState("Error");
                        isMandat = false;
                    }
                    if(!newEndUserLocation){
                        cells[7]?.setValueState("Error");
                        isMandat = false;
                    }
                })
                return isMandat;
            },
            fnCheckMandateSinglefields: function(){ 
                let localJsonModel = this.getOwnerComponent().getModel("localJsonModel");
                let isTransfer = localJsonModel.getProperty("/isTransfer");
                let isRequired = true;
            
                let newEndUserID = isTransfer ? this.byId("inputTransferEndUserNo") : this.byId("inputEndUserNo"),
                    newEndUserLoc = isTransfer ? this.byId("transferEndUserName") : this.byId("inputEndUserName");
            
                if (!newEndUserID?.getValue()) {
                    newEndUserID.setValueState("Error");
                    isRequired = false;
                } else {
                    newEndUserID.setValueState("None"); 
                }
            
                if (!newEndUserLoc?.getValue()) {
                    newEndUserLoc.setValueState("Error"); 
                    isRequired = false;
                } else {
                    newEndUserLoc.setValueState("None"); 
                }
            
                return isRequired;
            },       

            onNextCLick: function (oEvent) {        
                let localJsonModel = this.getOwnerComponent().getModel("localJsonModel"),
                    isMove = localJsonModel.getProperty("/isMove"),
                    isTransfer =  localJsonModel.getProperty("/isTransfer"),
                    isBulk = localJsonModel.getProperty("/isBulk"),
                    oDatePicker,
                    that = this;
                if(isBulk){
                    oDatePicker = "idDatePicker"
                    let isDateMand = that.fnCheckMandatDatePicker(oDatePicker);
                    let isFieldMand = that.fnCheckMandateBulkfields();
                    let isBulkMandat = isDateMand && isFieldMand;
                    oDatePicker = "idDatePicker";
                    if(!isBulkMandat){
                        MessageBox.error(that.oI18n.getText("MandateFields"));
                        return;
                    }
                    that.createPayload();
                }else{
                    let isRequired=that.fnCheckMandateSinglefields();
                    if(isMove && !isTransfer){
                        oDatePicker = "idDateOfMove";
                    }else if(isTransfer && !isMove){
                        oDatePicker = "idDateOfTransfer";
                    }
                    if(!that.fnCheckMandatDatePicker(oDatePicker) || !isRequired){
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
                            if(oAction == "YES"){                
                                that.fnSubmitMachineData();
                                localJsonModel.setProperty("/switchNextBtnEnable", true);
                                (that.oNodeWizard).setCurrentStep(that.omyMachineWizard);
                                that.fnResetFieldsSingleScenarioMove();
                                that.fnResetFieldsSingleScenarioTransfer();
                            }else{
                                return;
                            }
                        }
                    }
                );

                
            },
            

            fnSubmitMachineData: function(){
                var that = this;
                this.busy.open()
                let localJsonModel = this.getOwnerComponent().getModel("localJsonModel"),
                    payload = localJsonModel.getProperty("/generatedPayload"),
                    endPoint="/MyMachinesSNOW/api/x_ranpa_sn_int/machine_movements/portal_case";
                var Uri=this.getAppModulePath() + endPoint;
                $.ajax({
                    url:Uri,
                    method:"POST",
                    contentType: "application/json",
                    data: JSON.stringify(payload),
                    success: function (response) {
                       let successMsg =(that.oI18n)?.getText("SubmitMssg")+" "+ response?.result?.case_number;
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
            onSubmitVerify: function(){
                var that=this;
                MessageBox.confirm(
                    that.oI18n.getText("SubmitReq"),{
                        actions:[MessageBox.Action.YES,MessageBox.Action.NO],
                        emphasizedAction:MessageBox.Action.YES,
                        onClose: function (oAction){
                            if(oAction == "YES"){
                                that.onSelectVerified();
                            }else{
                                return;
                            }
                        }
                    }
                )
            },

            onSelectVerified: async function(){
                let oTable = this?.byId("Vermachinetabledata"),
                    that = this,
                    aSelectedItems = oTable?.getSelectedItems(),
                    reqInitiatedMsg = (that.oI18n)?.getText("reqInitiated"),
                    reqCompletedMsg = (that.oI18n)?.getText("reqCompleted");
                    MessageBox.information(reqInitiatedMsg, {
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

                for (const oItem of aSelectedItems) {
                    let aSelectedItemData = oItem?.getBindingContext()?.getObject();
                    await that.fnRowSelectVerification(aSelectedItemData);
                }
                MessageToast.show(reqCompletedMsg);
                
                
            },

            onSelectTableRowData: function (oEvent) {
                let localJsonModel = this.getOwnerComponent().getModel("localJsonModel"),
                    selectedDataPath = oEvent.getSource().getSelectedContextPaths(),
                    machineTable = this.byId("mymachinetabledata"),
                    isTransfer = localJsonModel.getProperty("/isTransfer"),
                    isMove = localJsonModel.getProperty("/isMove");
                if(isMove){
                    this.fnSetNewEndUserDropdown("inputEndUserNo", null, null);
                    this.fnSetNewEndUserNameDropdown("inputEndUserName", null, null);
                }else if(isTransfer){
                    this.fnSetNewEndUserNameDropdown("transferEndUserName", null, null);
                    this.fnSetNewEndUserDropdown("inputTransferEndUserNo", null, null);
                }

                this.fnResetFieldsSingleScenarioMove();
                this.fnResetFieldsSingleScenarioTransfer();
                if (machineTable) {
                    let aSelectedRowData = machineTable?.getSelectedItem()?.getBindingContext()?.getObject();
                    localJsonModel.setProperty("/selectedRowFormData", aSelectedRowData);
                }

                if (selectedDataPath?.length) {
                    localJsonModel.setProperty("/switchNextBtnEnable", true);
                    localJsonModel.setProperty("/isClickedRow", true);

                } else {
                    localJsonModel.setProperty("/switchNextBtnEnable", false);
                }
                (this.oNodeWizard).setCurrentStep(this.oFillingForm);
                localJsonModel.setProperty("/isStepSubmitEnabled", true);     
                
            },

            fnResetTableFieldsBulk: function(){
                let oTable = this?.byId("MyMachineTableBulk"),
                    idDatePicker=this?.byId("idDatePicker"),
                    idCommentBulk=this?.byId("idCommentBulk"),
                    oSelectedItems = oTable?.getSelectedItems();
                idCommentBulk?.setValue(null);
                idDatePicker?.setValue(null);
                idDatePicker?.setValueState("None");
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
                    selectedDataPath = oEvent.getSource().getSelectedContextPaths();
                    oEvent?.getParameter("listItem")?.getCells()[6]?.setSelectedKey(null);
                    oEvent?.getParameter("listItem")?.getCells()[7]?.setSelectedKey(null);

                if (selectedDataPath?.length) {
                    localJsonModel.setProperty("/isClickedRow", true);
                    this.fnSetNewEndUserDropdown(null, oEvent?.getParameter("listItem")?.getCells()[6], true);
                    this.fnSetNewEndUserNameDropdown(null, oEvent?.getParameter("listItem")?.getCells()[7], true);

                }else{
                    oEvent?.getParameter("listItem")?.getCells()[6]?.setSelectedKey(null);
                    oEvent?.getParameter("listItem")?.getCells()[6]?.setValue(null);
                    oEvent?.getParameter("listItem")?.getCells()[7]?.setValue(null);
                    oEvent?.getParameter("listItem")?.getCells()[8]?.setValue(null);
                    oEvent?.getParameter("listItem")?.getCells()[9]?.setValue(null);
                    oEvent?.getParameter("listItem")?.getCells()[10]?.setValue(null);
                    oEvent?.getParameter("listItem")?.getCells()[11]?.setValue(null);
                    oEvent?.getParameter("listItem")?.getCells()[12]?.setValue(null);
                }
                localJsonModel.setProperty("/isStepSubmitEnabled", true);
                this.fnSetMachineTableBulkEditability(oEvent);
            },

            setMaxLength: function (oEvent, length) {
                const oInput = oEvent?.getSource();
            
                const sValue = oInput?.getValue();
            
                if (sValue?.length > length) {
                    const sTruncatedValue = sValue?.substring(0, length);
                    oInput?.setValue(sTruncatedValue);
                    sap.m.MessageToast.show(`Maximum length of ${length} characters exceeded!`);
                }
            },
            
            createPayload: function () {
                var oLoginUserModel = this.getOwnerComponent().getModel("oLoggedInUsrMdl");
                var requestorEmail = oLoginUserModel?.getProperty("/email");
                let oTable = this.byId("MyMachineTableBulk"); 
                let oSelectedItems = oTable.getSelectedItems();
                let localJsonModel = this.getOwnerComponent().getModel("localJsonModel");
                let isTransfer = localJsonModel.getProperty("/isTransfer");
                let requestType = isTransfer ? "Transfer" : "Move";
                let singleOrBulk = oSelectedItems.length > 1 ? "BULK" : "SINGLE";
                let selectedItems = [];
                const formatDate = (date) => {
                    let d = new Date(date);
                    let day = String(d.getDate()).padStart(2, '0');
                    let month = String(d.getMonth() + 1).padStart(2, '0'); 
                    let year = d.getFullYear();
                    return `${year}-${month}-${day}`;
                };
                let dateOfMove = formatDate(localJsonModel.getProperty("/bulkDateOfMove")),
                    comments = localJsonModel.getProperty("/bulkGlobalComment");
                let customerId = (oSelectedItems[0]?.getCells())[0]?.getText();
                
                let selectedItemData=[];
                oSelectedItems.forEach((oItem) => {
                    let itemData = oItem.getBindingContext().getObject(); 
                    let cells = oItem.getCells();
                    let newEndUserID =cells[6].getValue();
                    let newEndUserLocation=cells[7].getValue();
                    let newDistributorNumber=cells[8].getValue();
                    let newDistributorName=cells[9].getValue();
                    let newDistributorAddress=cells[10].getValue();
                    let newDistributorState=cells[11].getValue();
                    let newDistributorCountry=cells[12].getValue();
                    selectedItemData.push( {
                        "serialNumber":itemData.SerialNumber ||"",
                        "legacySerialNumber": itemData.LegacySerialNumber ||"",
                        "newDistributorNumber":isTransfer ? newDistributorNumber : "",
                        "newDistributorName":isTransfer ? newDistributorName : "",
                        "newDistributorAddress":isTransfer ? newDistributorAddress : "",
                        "newDistributorState":isTransfer ? newDistributorState : "",
                        "newDistributorCountry":isTransfer ? newDistributorCountry : "",
                        "endUserID": itemData.LocationID ||"",
                        "endUserLocation": itemData.LocationDescription ||"",
                        "newEndUserID": newEndUserID,
                        "newEndUserLocation": newEndUserLocation,
                    });
                });
                let payload = {
                    requestType: requestType || "",
                    dateOfMove: dateOfMove || "",
                    comments: comments || "",
                    customerID: customerId || "",
                    requestedBy: requestorEmail,
                    selectedItems: selectedItemData,
                };
                localJsonModel.setProperty("/generatedPayload", payload);
            },

            createPayloadSingleSelect: function(){
                var oLoginUserModel = this.getOwnerComponent().getModel("oLoggedInUsrMdl");
                var requestorEmail = oLoginUserModel?.getProperty("/email");
                let oTable = this.byId("mymachinetabledata"); 
                let oSelectedItem = oTable.getSelectedItem();
                let localJsonModel = this.getOwnerComponent().getModel("localJsonModel");
                let isTransfer = localJsonModel.getProperty("/isTransfer");
                let requestType = isTransfer ? "Transfer" : "Move";
                let singleOrBulk = "SINGLE";
                const formatDate = (date) => {
                    let d = new Date(date);
                    let day = String(d.getDate()).padStart(2, '0');
                    let month = String(d.getMonth() + 1).padStart(2, '0'); 
                    let year = d.getFullYear();
                    return `${year}-${month}-${day}`;
                };
                let itemData =  oSelectedItem.getBindingContext().getObject();
                let selectedItem = [],
                    dateOfMove = isTransfer ? formatDate(this?.byId("idDateOfTransfer")?.getValue()): formatDate(this?.byId("idDateOfMove")?.getValue()),
                    comments =isTransfer ? this.byId("commentsInput")?.getValue() : this?.byId("comments")?.getValue(),
                    newEndUserID =isTransfer ? this.byId("inputTransferEndUserNo")?.getValue() : this.byId("inputEndUserNo")?.getValue(),
                    newEndUserLoc =isTransfer ? this.byId("transferEndUserName")?.getValue(): this.byId("inputEndUserName")?.getValue(),
                    newDistributorNumber=isTransfer ? this.byId("distributorNo")?.getValue(): "",
                    newDistributorName=isTransfer ? this.byId("distributorName")?.getValue():"",
                    newDistributorAddress=isTransfer? this.byId("distributorAddress")?.getValue():"",
                    newDistributorState=isTransfer ?this.byId("distributorState")?.getValue():"",
                    newDistributorCountry=isTransfer ? this.byId("distributorCountry")?.getValue():"";
                let obj = {
                    "serialNumber": itemData?.SerialNumber || "",
                    "legacySerialNumber":itemData?.LegacySerialNumber || "",
                    "newDistributorNumber":newDistributorNumber ||"",
                    "newDistributorName": newDistributorName|| "",
                    "newDistributorAddress":newDistributorAddress || "",
                    "newDistributorState":newDistributorState || "",
                    "newDistributorCountry":newDistributorCountry || "",
                    "endUserID": itemData?.LocationID || "",
                    "endUserLocation": itemData?.LocationDescription || "",
                    "newEndUserID": newEndUserID || "",
                    "newEndUserLocation": newEndUserLoc || "",
                }
                selectedItem.push(obj)
                let payload = {
                    requestType: requestType,
                    dateOfMove: dateOfMove || "",
                    comments: comments || "",
                    customerID:itemData.CustomerID,
                    requestedBy: requestorEmail,
                    selectedItems: selectedItem
                };
                localJsonModel.setProperty("/generatedPayload", payload);
            },
           fnFormatDate: function(date){
                let d = new Date(date);
                let day = String(d.getDate()).padStart(2, '0');
                let month = String(d.getMonth() + 1).padStart(2, '0'); 
                let year = d.getFullYear();
                return `${year}-${month}-${day}`;
            },

            fnRowSelectVerification :function(aSelectedRowData){
                return new Promise(resolve => {
                    var that = this;
                    let oPayload = {
                        serial_number: aSelectedRowData?.SerialNumber,
                        last_verification_date: that.fnFormatDate(new Date()), 
                        tag_id: ""
                    },
                    Uri=this.getAppModulePath()+"/MyMachinesCPI/machineverification";
                    $.ajax({
                        url:Uri,
                        method:"POST",
                        contentType: "application/json",
                        data: JSON.stringify(oPayload),
                        success: function (response) {
                            let successMsg =(that.oI18n)?.getText("submitMsgVerify");
                            MessageToast.show(successMsg)
                            resolve(true)
                        },
                        error: function (error) {
                            let errorMsg =(that.oI18n)?.getText("errorMsgVerify")
                            MessageBox.error(errorMsg);
                            resolve(true)
                        }
                    })
                })
             },
            
            
            resetBulkMachineTable: function () {
                var oTable = this.byId("MyMachineTableBulk"); 
                let localJsonModel = this.getOwnerComponent().getModel("localJsonModel");
                var isTransfer= localJsonModel.getProperty("/isTransfer");
                if (oTable) {
                    var oRows = oTable?.getItems();

                    oRows?.forEach(function (oItem) {
                        oItem?.setSelected(false);
                        const oInput3 = oItem.getCells()[6];
                        const oInput4 = oItem.getCells()[7];
                        oInput3.setEditable(false);
                        oInput4.setEditable(false);
                        if(isTransfer){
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
                    if(isTransfer){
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
                    if(isTransfer){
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
            onSelectEndUserNo: function(oEvent){
                var oSelectedItemText = oEvent?.getParameter("selectedItem")?.getAdditionalText();
                if(oSelectedItemText){
                    this.byId("inputEndUserName")?.setSelectedKey(oSelectedItemText);
                    this.byId("inputEndUserName")?.setValue(oSelectedItemText);
                    this.byId("inputEndUserName")?.setValueState("None");
                    this.byId("inputEndUserNo")?.setValueState("None");
                }else{
                    this.byId("inputEndUserName")?.setValueState("Error");
                    this.byId("inputEndUserNo")?.setValueState("Error");
                    this.byId("inputEndUserName")?.setSelectedKey(null);
                    this.byId("inputEndUserName")?.setValue(null);
                }
                
            },
            onSelectEndUserName: function(oEvent){
                var oSelectedItemText = oEvent?.getSource()?.getSelectedKey();
                if(oSelectedItemText){
                    this.byId("inputEndUserNo")?.setSelectedKey(oSelectedItemText);
                    this.byId("inputEndUserNo")?.setValue(oSelectedItemText);
                    this.byId("inputEndUserNo")?.setValueState("None");
                    this.byId("inputEndUserName")?.setValueState("None");
                }else{
                    this.byId("inputEndUserNo")?.setValueState("Error");
                    this.byId("inputEndUserName")?.setValueState("Error");
                    this.byId("inputEndUserNo")?.setSelectedKey(null);
                    this.byId("inputEndUserNo")?.setValue(null);
                }

            },
            onSelectEndUserTransferName: function(oEvent){
                var oSelectedItemText = oEvent?.getSource()?.getSelectedKey();
                if(oSelectedItemText){
                    this.byId("inputTransferEndUserNo")?.setSelectedKey(oSelectedItemText);
                    this.byId("inputTransferEndUserNo")?.setValue(oSelectedItemText);
                    this.byId("inputTransferEndUserNo")?.setValueState("None");
                    this.byId("transferEndUserName")?.setValueState("None");
                }else{
                    this.byId("inputTransferEndUserNo")?.setValueState("Error");
                    this.byId("transferEndUserName")?.setValueState("Error");
                    this.byId("inputTransferEndUserNo")?.setSelectedKey(null);
                    this.byId("inputTransferEndUserNo")?.setValue(null);
                }

            },
            onSelectTransferEndUserNo: function(oEvent){
                var oSelectedItem2=oEvent?.getParameter("selectedItem")?.getAdditionalText();
                if(oSelectedItem2){
                    this.byId("transferEndUserName").setSelectedKey(oSelectedItem2);
                    this.byId("transferEndUserName").setValue(oSelectedItem2);
                    this.byId("transferEndUserName").setValueState("None");
                }else{
                    this.byId("transferEndUserName")?.setSelectedKey(null);
                    this.byId("transferEndUserName")?.setValue(null);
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
            },

            fnSetNewEndUserDropdown: function(newEndUserInputId, isBulkEndUserInput, isBulk){
                let aSelectedCustomers = this.getOwnerComponent().getModel("localJsonModel").getProperty("/aSelectedCustomers"); 
                let oLocationComboBox = this.byId(newEndUserInputId);
                let oModel = this.getView().getModel();
                this.getOwnerComponent().getModel("localJsonModel").setProperty("/aSelectedCustomers", aSelectedCustomers);

                if(isBulk){
                    oLocationComboBox = isBulkEndUserInput;
                }
                if (aSelectedCustomers?.length) {
                    let sfilter = [];
                    aSelectedCustomers?.map(item => {
                        let oFilter = new Filter("CustomerID", FilterOperator.EQ, item);
                        sfilter.push(oFilter);
                    })
                    oLocationComboBox.bindItems({
                        path: "/ZC_MyMachinesLocations", 
                        template: new sap.ui.core.ListItem({
                            key: "{ID}",
                            text: "{ID}",
                            additionalText: "{Description}",
                        }),
                        filters: sfilter,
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
            fnSetNewEndUserNameDropdown: function(newEndUserInputName, isBulkEndUserInput, isBulk){
                let aSelectedCustomers = this.getOwnerComponent().getModel("localJsonModel").getProperty("/aSelectedCustomers"); 
                let oLocationComboBox = this.byId(newEndUserInputName);
                let oModel = this.getView().getModel(); 
                this.getOwnerComponent().getModel("localJsonModel").setProperty("/aSelectedCustomers", aSelectedCustomers);

                if(isBulk){
                    oLocationComboBox = isBulkEndUserInput;
                }
                if (aSelectedCustomers?.length) {
                    let sfilter = [];
                    aSelectedCustomers?.map(item => {
                        let oFilter = new Filter("CustomerID", FilterOperator.EQ, item);
                        sfilter.push(oFilter);
                    })
                    oLocationComboBox.bindItems({
                        path: "/ZC_MyMachinesLocations", 
                        template: new sap.ui.core.ListItem({
                            key: "{ID}",
                            text: "{Description}",
                            additionalText: "{ID}",
                        }),
                        filters: sfilter,
                    });
                } else {
                    oLocationComboBox.unbindItems();
                    oLocationComboBox.bindItems({
                        path: "/ZC_MyMachinesLocations",
                        template: new sap.ui.core.ListItem({
                            key: "{ID}",
                            text: "{Description}",
                            additionalText: "{ID}",
                        }),
                    });
                }
            },

            onCustomerChange: function (oEvent) {
                const aSelectedCustomers = oEvent.getSource().getSelectedKeys(); 
                const oLocationComboBox = this.byId("inputLocations"); 
                const oModel = this.getView().getModel(); 
                this.getOwnerComponent().getModel("localJsonModel").setProperty("/aSelectedCustomers", aSelectedCustomers);

                if (aSelectedCustomers.length) {
                    let sfilter = [];
                    aSelectedCustomers.map(item => {
                        let oFilter = new Filter("CustomerID", FilterOperator.EQ, item);
                        sfilter.push(oFilter);
                    })
                    oLocationComboBox.bindItems({
                        path: "/ZC_MyMachinesLocations", 
                        template: new sap.ui.core.ListItem({
                            key: "{ID}",
                            text: "{Description}",
                            additionalText: "{ID}",
                        }),
                        filters: sfilter,
                    });
                } else {
                    oLocationComboBox.unbindItems();
                    oLocationComboBox.bindItems({
                        path: "/ZC_MyMachinesLocations",
                        template: new sap.ui.core.ListItem({
                            key: "{ID}",
                            text: "{Description}",
                            additionalText: "{ID}",
                        }),
                    });
                }
            }
        });
    });
