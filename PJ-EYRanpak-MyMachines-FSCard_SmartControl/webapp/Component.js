sap.ui.define([
	"sap/ui/core/UIComponent",
	"ranpak/wz/machinelist/model/ErrorHandler"
], function (UIComponent, ErrorHandler) {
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
			this._loadCSS();

			// enable routing
			this.getRouter().initialize();

			// delegate error handling
			ErrorHandler.register(this);
		},

		_loadCSS: function () {
			const sURL = jQuery.sap.getModulePath("ranpak.wz.machinelist") + "/css/style.css";
			jQuery.sap.includeStyleSheet(sURL);
		}
	});
});

