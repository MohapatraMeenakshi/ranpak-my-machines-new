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
		}

	});
});