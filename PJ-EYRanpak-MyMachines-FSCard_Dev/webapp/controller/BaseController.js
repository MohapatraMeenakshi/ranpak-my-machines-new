/*
  @copyright@
*/
sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"../model/formatter",
	"../model/constant",
	"sap/ui/core/Fragment",
	"sap/ui/model/Filter",
	"sap/ui/model/FilterOperator",
	"sap/m/MultiInput",
	"sap/m/Input",
	"sap/m/MultiComboBox",
	"sap/m/DateRangeSelection"
], function (Controller, Formatter, CONSTANT, Fragment, Filter, FilterOperator, MultiInput, Input, MultiComboBox, DateRangeSelection) {
	return Controller.extend("ranpak.wz.machinelist.controller.BaseController", {
		/**
		 * store dialogs
		 */
		_mDialogs: {},

		/**
		 * Make formatter available to view
		 */
		formatter: Formatter,

		/**
		 * Make constant available to view
		 */
		CONSTANT: CONSTANT,

		/**
		 * Convenience method for getting the view model by name in every controller of the application.
		 * @public
		 * @param {string} sName the model name
		 * @returns {sap.ui.model.Model} the model instance
		 */
		getModel: function (sName) {
			return this.getView().getModel(sName);
		},

		/**
		 * Convenience method for setting the view model in every controller of the application.
		 * @public
		 * @param {sap.ui.model.Model} oModel the model instance
		 * @param {string} sName the model name
		 * @returns {sap.ui.mvc.View} the view instance
		 */
		setModel: function (oModel, sName) {
			return this.getView().setModel(oModel, sName);
		},

		/**
		 * Convenience method for getting the resource bundle.
		 * @public
		 * @returns {sap.ui.model.resource.ResourceModel} the resourceModel of the component
		 */
		getResourceBundle: function () {
			return this.getOwnerComponent().getModel("i18n").getResourceBundle();
		},

		/**
		 * retreive filters from filter controls
		 * @private
		 * @param {sap.ui.core.Control} oControl
		 * @returns {sap.ui.model.Filter} filter
		 */
		_getFilterFromControl: function (oControl) {
			const sFilterProp = oControl.data("filterProp");
			const sFilterOperator = oControl.data("filterOperator");
			if (oControl instanceof MultiInput) {
				const aTokens = oControl.getTokens();
				const aFilters = [];
				if (aTokens.length === 0) {
					return null;
				}
				for (let i = 0; i < aTokens.length; i++) {
					aFilters.push(new Filter(sFilterProp, FilterOperator[sFilterOperator], aTokens[i].getKey()));
				}
				return new Filter(aFilters, false);
			}
			if (oControl instanceof Input) {
				const sValue = oControl.getValue().trim();
				if (!sValue) {
					return null;
				}
				return new Filter(sFilterProp, FilterOperator[sFilterOperator], sValue);
			}
			if (oControl instanceof MultiComboBox) {
				const aKeys = oControl.getSelectedKeys();
				const aFilters = [];
				if (aKeys.length === 0) {
					return null;
				}
				for (let i = 0; i < aKeys.length; i++) {
					aFilters.push(new Filter(sFilterProp, FilterOperator[sFilterOperator], aKeys[i]));
				}
				return new Filter(aFilters, false);
			}
			if (oControl instanceof DateRangeSelection) {
				const dDateValue = oControl.getValue();
				if (dDateValue.length > 0) {
					const dStartDateValue = oControl.getProperty("dateValue");
					const dEndDateValue = oControl.getProperty("secondDateValue");
					const sStartDate = this.formatter.getDateString(dStartDateValue);
					const sEndDate = this.formatter.getDateString(dEndDateValue);
					return new Filter(sFilterProp, FilterOperator.BT, sStartDate, sEndDate);
				}
			}
			return null;
		},

		/**
		 * Convenience method for showing dialogs
		 * @public
		 * @param {string} sName dialog name
		 * @param {function} fnInit initial function
		 */
		_showDialog: function (sName, fnInit) {
			const oView = this.getView();
			if (!this._mDialogs[sName]) {
				this._mDialogs[sName] = Fragment.load({
					id: oView.getId(),
					name: "ranpak.wz.machinelist.fragment." + sName,
					controller: this
				}).then(function (oDialog) {
					oView.addDependent(oDialog);
					if (fnInit) {
						fnInit(oDialog);
					}
					return oDialog;
				});
			}
			this._mDialogs[sName].then(function (oDialog) {
				oDialog.open();
			});
		}

	});
});