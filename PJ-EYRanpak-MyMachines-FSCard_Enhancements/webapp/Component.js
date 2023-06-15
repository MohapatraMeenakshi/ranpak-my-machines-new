sap.ui.define([
	"sap/ui/core/UIComponent",
	"sap/ui/Device",
	"ranpak/wz/machinelist/model/models"
], function (UIComponent, Device, models) {
	"use strict";

	return UIComponent.extend("ranpak.wz.machinelist.Component", {
		metadata: {
			manifest: "json"
		},

		/**
		 * The component is initialized by UI5 automatically during the startup of the app and calls the init method once.
		 * @public
		 * @override
		 */
		init: function () {
			// call the base component's init function
			UIComponent.prototype.init.apply(this, arguments);

			// enable routing
			this.getRouter().initialize();

			// set the device model
			this.setModel(models.createDeviceModel(), "device");
		}
	});
});

