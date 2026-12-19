import { UserGetRolesModel } from '../user-get-roles.model';

describe('UserGetRolesModel', () => {
  describe('toViewData', () => {
    it('answers the id and the name of each role', () => {
      const data = UserGetRolesModel.toViewData([
        { id: '1', name: 'admin' },
        { id: '2', name: 'editor' },
      ]);

      expect(data).toEqual([
        { id: '1', name: 'admin' },
        { id: '2', name: 'editor' },
      ]);
    });
  });
});
