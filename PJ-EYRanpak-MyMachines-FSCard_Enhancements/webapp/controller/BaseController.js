sap.ui.define([
	"sap/ui/core/mvc/Controller"
], function (Controller) {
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
		// getUserDetails: function () {
		// 	var oModulePath = this.getAppModulePath();
		// 	var sUrl = oModulePath + "/user-api/currentUser";
		// 	var oSrvModel = new JSONModel();
		// 	var oResltDta;
		// 	oSrvModel.loadData(sUrl, true, "GET", false, false);
		// 	oSrvModel.attachRequestCompleted(function (oEvent) {
		// 		if (oEvent.getParameter("success")) {
		// 			oResltDta = oEvent.getSource().getData();
		// 		} else {
		// 			MessageToast.show("Error in Retrieving User Details");
		// 		}
		// 	}.bind(this));
		// 	oSrvModel.attachRequestFailed(function (oEvent) {
		// 		MessageToast.show("Error in Retrieving User Details");
		// 	}.bind(this));
		// }

	});
});