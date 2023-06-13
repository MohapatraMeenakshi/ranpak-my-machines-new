// This class provides a static error-handling facility. Its only method (register) is called during application startup.
// Suitable error handlers are attached to the OData model of this app.

sap.ui.define(
	[
		"sap/m/MessageBox",
		"sap/m/Text",
		"sap/m/List",
		"sap/m/StandardListItem",
		"sap/m/Button",
		"sap/m/Dialog",
		"sap/ui/model/json/JSONModel",
	],
	function (
		MessageBox,
		Text,
		List,
		StandardListItem,
		Button,
		Dialog,
		JSONModel
	) {
		"use strict";

		return {
			register: function (oComponent) {
				this._oComponent = oComponent;
				this._oResourceBundle = oComponent
					.getModel("i18n")
					.getResourceBundle();
				this._sErrorText = this._oResourceBundle.getText("Error.Text");

				var oModels = oComponent.getManifestEntry("sap.ui5").models;

				for (var sModel in oModels) {
					if (
						oModels[sModel].type ===
						"sap.ui.model.odata.v2.ODataModel"
					) {
						let oModel;
						if (sModel) {
							oModel = oComponent.getModel(sModel);
						} else {
							oModel = oComponent.getModel();
						}

						oModel.attachMetadataFailed(function (oEvent) {
							var oParams = oEvent.getParameters();
							this._showServiceError(oParams.response);
						}, this);

						oModel.attachRequestFailed(function (oEvent) {
							var oParams = oEvent.getParameters();
							if (
								oParams.response.statusCode !== "404" ||
								(oParams.response.statusCode === 404 &&
									oParams.response.responseText.indexOf(
										"Cannot POST"
									) === 0)
							) {
								this._showServiceError(oParams.response);
							} else if (oParams.response.statusCode === "404") {
								this._showServiceError(oParams.response);
							}
						}, this);
					}
				}
				this._model = new JSONModel({
					text: this._sErrorText,
					errors: [],
				});
			},

			registerModel: function (oModel, oComponent) {
				this._oResourceBundle = oComponent
					.getModel("i18n")
					.getResourceBundle();
				this._oComponent = oComponent;
				this._sErrorText = this._oResourceBundle.getText("Error.Text");

				oModel.attachMetadataFailed(function (oEvent) {
					var oParams = oEvent.getParameters();
					this._showServiceError(oParams.response);
				}, this);

				oModel.attachRequestFailed(function (oEvent) {
					var oParams = oEvent.getParameters();
					if (
						oParams.response.statusCode !== "404" ||
						(oParams.response.statusCode === 404 &&
							oParams.response.responseText.indexOf(
								"Cannot POST"
							) === 0)
					) {
						this._showServiceError(oParams.response);
					} else if (oParams.response.statusCode === "404") {
						this._showServiceError(oParams.response);
					}
				}, this);
				this._model = new JSONModel({
					text: this._sErrorText,
					errors: [],
				});
			},
			_showServiceError: function (sDetails) {
				var aErrors = [];
				var oError;
				var oI18n = this._oResourceBundle;

				if (this._bMessageOpen) {
					return;
				}
				this._bMessageOpen = true;

				// Process Inner Error
				try {
					if (sDetails[0]) {
						oError = JSON.parse(sDetails[0].responseText);
					} else {
						oError = JSON.parse(sDetails.responseText);
					}

					aErrors = oError.error.innererror.errordetails.map(
						function (oErr) {
							var sTarget = "";

							sTarget = oErr.target;

							return {
								type: oErr.severity,
								message: oErr.message.value,
								target: sTarget !== "" ? sTarget : oErr.message,
							};
						}
					);

					if (aErrors.length === 0) {
						aErrors = [
							{
								type: "error",
								target: oError.error.message.value,
							},
						];
					}
				} catch (e) {
					// Ignore Error
					aErrors = [];
				}

				if (aErrors.length === 0) {
					MessageBox.error(this._sErrorText, {
						id: "serviceErrorMessageBox",
						details: sDetails,
						styleClass: this._oComponent.getContentDensityClass(),
						actions: [MessageBox.Action.CLOSE],
						onClose: function () {
							this._bMessageOpen = false;
						}.bind(this),
					});
				} else {
					this._model.setProperty("/errors", aErrors);
					this._getDialog().open();
				}
			},
			_getDialog: function () {
				if (!this._dialog) {
					var oTemplate = new StandardListItem({
						icon: "{= ${type} === 'error' ? 'sap-icon://message-error' : 'sap-icon://message-warning'}",
						title: "{message}",
						// description: "{message}",
					});
					oTemplate.addEventDelegate(
						{
							onAfterRendering: function () {
								var sType =
									this.getBindingContext().getProperty(
										"type"
									);
								if (sType === "error") {
									this.$().addClass("errorIcon");
								} else if (sType === "warning") {
									this.$().addClass("warningIcon");
								}
							},
						},
						oTemplate
					);

					var oText = new Text({
						text: "{text}",
					}).addStyleClass("sapUiSmallMargin");

					var oList = new List({
						items: {
							path: "errors",
							template: oTemplate,
						},
					});
					this._dialog = new Dialog({
						title: "Error",
						state: "Error",
						icon: "sap-icon://message-error",

						content: [oText, oList],
						buttons: [
							new sap.m.Button({
								text: this._oResourceBundle.getText(
									"Button.Close"
								),
								press: function () {
									this._dialog.close();
									this._bMessageOpen = false;
								}.bind(this),
							}),
						],
					});
				}
				this._dialog.setModel(this._model);
				this._dialog.bindElement("/");
				return this._dialog;
			},
		};
	}
);
