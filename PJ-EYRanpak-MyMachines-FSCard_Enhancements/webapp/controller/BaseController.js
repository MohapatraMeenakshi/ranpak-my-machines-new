sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"sap/ui/model/json/JSONModel",
	"sap/m/MessageToast"

], function (Controller, JSONModel, MessageToast) {
	"use strict";

	return Controller.extend("ranpak.wz.machinelist.controller.BaseController", {
		getAppModulePath: function () {
			var oModulePath = jQuery.sap.getModulePath("ranpak.wz.machinelist");
			return oModulePath;
		},
		resetAttachMdl: function () {
			var oAttachmentMdl = this.getOwnerComponent().getModel("oAttachmentMdl");
			oAttachmentMdl.setProperty("/results", []);
			oAttachmentMdl.refresh(true);
		},
		getUserDetails: function () {
			var oModulePath = this.getAppModulePath();
			var sUrl = oModulePath + "/user-api/currentUser";
			var oLoginUserModel = this.getOwnerComponent().getModel("oLoggedInUsrMdl");
			var oSrvModel = this.getOwnerComponent().getModel("oSrvModel");
			oSrvModel.loadData(sUrl, true, "GET", false, false);

			oSrvModel.attachRequestCompleted(function (oEvent) {
				if (oEvent.getParameter("success")) {
					var oResltDta = oEvent.getSource().getData();
					oLoginUserModel.setData(oResltDta); 
					
					var oAppScope = oResltDta.scopes;
					oLoginUserModel.setProperty("/isExternalUser", false);
					for (var i = 0; i < oAppScope.length; i++) {
						if (oAppScope[i].indexOf("my_machines_external") !== -1) {
							oLoginUserModel.setProperty("/isExternalUser", true);
							break;
						}
					}
				} else {
					MessageToast.show("Error in Retrieving User Details");
				}
			}.bind(this));

			oSrvModel.attachRequestFailed(function () {
				MessageToast.show("Error in Retrieving User Details");
			}.bind(this));
		}


	});
});