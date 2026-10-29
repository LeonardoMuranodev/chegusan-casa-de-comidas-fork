'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    try {
      await queryInterface.removeConstraint('branch_schedules', 'branch_schedules_branch_day_unique');
    } catch (e) {
      console.warn('Could not remove constraint branch_schedules_branch_day_unique:', e.message);
    }

    try {
      await queryInterface.removeIndex('branch_schedules', 'branch_schedules_branch_day_unique');
    } catch (e) {
      // ignore
    }

    try {
      await queryInterface.addIndex('branch_schedules', ['branch_id', 'day_of_week'], {
        name: 'branch_schedules_branch_day_idx',
      });
    } catch (e) {
      console.warn('Index branch_schedules_branch_day_idx might already exist:', e.message);
    }
  },

  async down(queryInterface, Sequelize) {
    try {
      await queryInterface.removeIndex('branch_schedules', 'branch_schedules_branch_day_idx');
    } catch (e) {
      // ignore
    }

    await queryInterface.addConstraint('branch_schedules', {
      fields: ['branch_id', 'day_of_week'],
      type: 'unique',
      name: 'branch_schedules_branch_day_unique',
    });
  },
};
